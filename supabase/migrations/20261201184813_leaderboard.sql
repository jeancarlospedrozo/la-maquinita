-- Leaderboards reales (specs/004-game-leaderboard).
--
-- Modelo de acceso: `scores` tiene RLS activado y NINGUNA política, así que `anon` y
-- `authenticated` no pueden leerla ni escribirla directamente. Todo pasa por las funciones
-- `security definer` de abajo, que validan, limitan y nunca devuelven `player_id`.

-- ---------------------------------------------------------------------------
-- Juegos que aceptan puntuaciones
-- ---------------------------------------------------------------------------

create table public.leaderboard_games (
  slug text primary key,
  max_score integer not null check (max_score > 0),
  score_step integer not null default 1 check (score_step > 0)
);

comment on table public.leaderboard_games is
  'Juegos con motor real que aceptan puntuaciones. Debe coincidir con los juegos con `engine` en lib/data.ts.';

alter table public.leaderboard_games enable row level security;

create policy leaderboard_games_read
  on public.leaderboard_games
  for select
  to anon, authenticated
  using (true);

-- Ladrillazo: 150 bloques (72 + 42 + 36) × 10 puntos = 1500.
insert into public.leaderboard_games (slug, max_score, score_step)
values ('ladrillazo', 1500, 10);

-- ---------------------------------------------------------------------------
-- Puntuaciones
-- ---------------------------------------------------------------------------

create table public.scores (
  id bigint generated always as identity primary key,
  game_slug text not null references public.leaderboard_games (slug),
  initials char(3) not null check (initials ~ '^[A-Z0-9]{3}$'),
  score integer not null check (score >= 0),
  player_id uuid not null,
  created_at timestamptz not null default now()
);

comment on table public.scores is
  'Puntuaciones guardadas. RLS sin políticas: solo se accede mediante submit_score, get_leaderboard, get_game_summary y get_global_records.';
comment on column public.scores.player_id is
  'Identificador anónimo del navegador (localStorage lm-player). Nunca se devuelve a otros visitantes.';

create index scores_game_rank_idx
  on public.scores (game_slug, score desc, created_at asc, id asc);
create index scores_game_created_idx
  on public.scores (game_slug, created_at desc);
create index scores_player_created_idx
  on public.scores (player_id, created_at desc);

alter table public.scores enable row level security;
-- Sin políticas a propósito (ver cabecera). Además se retiran los privilegios por defecto.
revoke all on table public.scores from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Periodos (zona horaria del portal: America/Bogota)
-- ---------------------------------------------------------------------------

create function public.period_start(p_period text)
returns timestamptz
language plpgsql
stable
set search_path = ''
as $$
begin
  case p_period
    when 'today' then
      return date_trunc('day', now() at time zone 'America/Bogota') at time zone 'America/Bogota';
    when 'week' then
      return now() - interval '7 days';
    when 'month' then
      return now() - interval '30 days';
    when 'all' then
      return '-infinity'::timestamptz;
    else
      raise exception using message = 'invalid_period';
  end case;
end;
$$;

revoke execute on function public.period_start(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Guardar una puntuación
-- ---------------------------------------------------------------------------

create function public.submit_score(
  p_game text,
  p_initials text,
  p_score integer,
  p_player uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_game public.leaderboard_games;
  v_initials text := upper(coalesce(p_initials, ''));
  v_blocklist constant text[] := array[
    'ASS', 'FUK', 'FUC', 'KKK', 'NAZ', 'SEX', 'XXX', 'PUT', 'PTA',
    'CUL', 'CAC', 'MRD', 'VRG', 'HDP', 'PNE', 'CLO', 'JOD'
  ];
  v_row public.scores;
  v_rank bigint;
begin
  select * into v_game from public.leaderboard_games where slug = p_game;
  if not found then
    raise exception using message = 'game_not_accepted';
  end if;

  if v_initials !~ '^[A-Z0-9]{3}$' then
    raise exception using message = 'invalid_initials';
  end if;
  if v_initials = any (v_blocklist) then
    raise exception using message = 'blocked_initials';
  end if;

  if p_score is null
    or p_score < 0
    or p_score > v_game.max_score
    or p_score % v_game.score_step <> 0 then
    raise exception using message = 'invalid_score';
  end if;

  if p_player is null then
    raise exception using message = 'invalid_player';
  end if;

  -- Serializa los guardados del mismo jugador para que el límite no se salte en paralelo.
  perform pg_advisory_xact_lock(hashtextextended(p_player::text, 0));

  if (
    select count(*) from public.scores
    where player_id = p_player and created_at > now() - interval '60 seconds'
  ) >= 5
  or (
    select count(*) from public.scores
    where game_slug = p_game and created_at > now() - interval '60 seconds'
  ) >= 60 then
    raise exception using message = 'rate_limited';
  end if;

  insert into public.scores (game_slug, initials, score, player_id)
  values (p_game, v_initials, p_score, p_player)
  returning * into v_row;

  select count(*) + 1 into v_rank
  from public.scores s
  where s.game_slug = p_game
    and (
      s.score > v_row.score
      or (s.score = v_row.score and (s.created_at, s.id) < (v_row.created_at, v_row.id))
    );

  return jsonb_build_object('ok', true, 'rank', v_rank, 'is_record', v_rank = 1);
end;
$$;

-- ---------------------------------------------------------------------------
-- Clasificación de un juego en un periodo
-- ---------------------------------------------------------------------------

create function public.get_leaderboard(
  p_game text,
  p_period text,
  p_player uuid,
  p_limit integer default 10,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_from timestamptz := public.period_start(p_period);
  v_limit integer := least(greatest(coalesce(p_limit, 10), 1), 50);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_rows jsonb;
  v_my_best jsonb;
  v_total bigint;
begin
  with ranked as (
    select
      row_number() over (order by s.score desc, s.created_at asc, s.id asc) as rank,
      s.initials,
      s.score,
      s.created_at,
      (p_player is not null and s.player_id = p_player) as is_mine
    from public.scores s
    where s.game_slug = p_game and s.created_at >= v_from
  )
  select
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'rank', r.rank,
          'initials', r.initials,
          'score', r.score,
          'created_at', r.created_at,
          'is_mine', r.is_mine
        ) order by r.rank
      ) filter (where r.rank > v_offset and r.rank <= v_offset + v_limit),
      '[]'::jsonb
    ),
    (
      array_agg(
        jsonb_build_object(
          'rank', r.rank,
          'initials', r.initials,
          'score', r.score,
          'created_at', r.created_at
        ) order by r.rank
      ) filter (where r.is_mine)
    )[1],
    count(*)
  into v_rows, v_my_best, v_total
  from ranked r;

  return jsonb_build_object(
    'rows', v_rows,
    'my_best', v_my_best,
    'has_more', v_total > v_offset + v_limit
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Resumen para la pantalla de juego
-- ---------------------------------------------------------------------------

create function public.get_game_summary(p_game text, p_player uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'record', (
      select jsonb_build_object('initials', s.initials, 'score', s.score)
      from public.scores s
      where s.game_slug = p_game
      order by s.score desc, s.created_at asc, s.id asc
      limit 1
    ),
    'my_best', (
      select max(s.score)
      from public.scores s
      where s.game_slug = p_game and p_player is not null and s.player_id = p_player
    ),
    'top10_threshold', (
      select s.score
      from public.scores s
      where s.game_slug = p_game
      order by s.score desc, s.created_at asc, s.id asc
      offset 9
      limit 1
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- Récord de cada juego en un periodo (pestaña "Global")
-- ---------------------------------------------------------------------------

create function public.get_global_records(p_period text, p_player uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with tops as (
    select distinct on (s.game_slug)
      s.game_slug,
      s.initials,
      s.score,
      s.created_at,
      (p_player is not null and s.player_id = p_player) as is_mine
    from public.scores s
    where s.created_at >= public.period_start(p_period)
    order by s.game_slug, s.score desc, s.created_at asc, s.id asc
  )
  select jsonb_build_object(
    'rows',
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'game_slug', t.game_slug,
          'initials', t.initials,
          'score', t.score,
          'created_at', t.created_at,
          'is_mine', t.is_mine
        ) order by t.created_at desc
      ),
      '[]'::jsonb
    )
  )
  from tops t;
$$;

-- ---------------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------------

revoke execute on function public.submit_score(text, text, integer, uuid) from public;
revoke execute on function public.get_leaderboard(text, text, uuid, integer, integer) from public;
revoke execute on function public.get_game_summary(text, uuid) from public;
revoke execute on function public.get_global_records(text, uuid) from public;

grant execute on function public.submit_score(text, text, integer, uuid) to anon, authenticated;
grant execute on function public.get_leaderboard(text, text, uuid, integer, integer) to anon, authenticated;
grant execute on function public.get_game_summary(text, uuid) to anon, authenticated;
grant execute on function public.get_global_records(text, uuid) to anon, authenticated;

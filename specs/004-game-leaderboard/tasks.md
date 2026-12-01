---
description: "Task list for real game leaderboards"
---

# Tasks: Real game leaderboards

**Input**: Design documents from `specs/004-game-leaderboard/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/database-functions.md](./contracts/database-functions.md),
[contracts/leaderboard-seam.md](./contracts/leaderboard-seam.md), [quickstart.md](./quickstart.md)

**Tests**: Not requested (the project has no test suite). Each story ends with its manual scenario
from [quickstart.md](./quickstart.md); the quality gates run in the last phase.

**Ground rules for every task**:

- All visible text in Spanish (constitution I). Reuse tokens and `lm-*` classes; elements with an
  explicit size and a border get `box-content` (constitution II).
- Components never import `@supabase/*` and never call `rpc` directly: only `lib/leaderboard.ts`
  does (constitution V).
- No `Date.now()`/`Math.random()` during render; network calls only in effects or handlers
  (constitution III).
- Never try schema changes on the remote project; everything goes through the migration and the
  local stack (`npm run db:start`, `npm run db:reset`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: User story from spec.md (US1–US4)

---

## Phase 1: Setup

**Purpose**: Local database stack and the empty migration file

- [x] T001 Start the local stack with `npm run db:start` (Docker) and point `.env.local` at it (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` and the publishable key from `npm run db:status`); do not commit `.env.local`
- [x] T002 Create the migration with `npx supabase migration new leaderboard`, producing `supabase/migrations/<timestamp>_leaderboard.sql` (first migration of the project)

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: Schema, database functions, generated types, player store and data seam. Every story
depends on this phase.

- [x] T003 In `supabase/migrations/<timestamp>_leaderboard.sql`, create table `public.leaderboard_games` (`slug text primary key`, `max_score integer not null check (max_score > 0)`, `score_step integer not null default 1 check (score_step > 0)`), `alter table ... enable row level security`, policy `leaderboard_games_read` `for select to anon, authenticated using (true)`, no write policies, and seed `insert into public.leaderboard_games values ('ladrillazo', 1500, 10)` (1500 = 150 blocks × `BLOCK_POINTS` 10, research R4)
- [x] T004 In the same migration, create table `public.scores`: `id bigint generated always as identity primary key`, `game_slug text not null references public.leaderboard_games(slug)`, `initials char(3) not null check (initials ~ '^[A-Z0-9]{3}$')`, `score integer not null check (score >= 0)`, `player_id uuid not null`, `created_at timestamptz not null default now()`; indexes `(game_slug, score desc, created_at asc)`, `(game_slug, created_at desc)`, `(player_id, created_at desc)`; `enable row level security` with **no policies** (data-model.md, plan Complexity Tracking); add a SQL comment explaining that access is only through the functions
- [x] T005 In the same migration, add a private helper `public.period_start(p_period text) returns timestamptz` (`stable`, `set search_path = ''`): `'today'` → `date_trunc('day', now() at time zone 'America/Bogota') at time zone 'America/Bogota'`, `'week'` → `now() - interval '7 days'`, `'month'` → `now() - interval '30 days'`, `'all'` → `'-infinity'`, anything else → `raise exception 'invalid_period'` (research R6). Revoke execute from `public`, `anon`, `authenticated`
- [x] T006 In the same migration, create `public.submit_score(p_game text, p_initials text, p_score integer, p_player uuid) returns jsonb`, `security definer`, `set search_path = ''`, objects schema-qualified, following contracts/database-functions.md exactly: uppercase initials; raise `game_not_accepted` if the game is not in `leaderboard_games`; `invalid_initials` unless `^[A-Z0-9]{3}$`; `blocked_initials` if in a constant blocklist array (at least: `ASS`, `FUK`, `FUC`, `KKK`, `NAZ`, `SEX`, `XXX`, `PUT`, `PTA`, `CUL`, `CAC`, `MRD`, `VRG`, `HDP`, `PNE`, `CLO`, `JOD`); `invalid_score` if null, `< 0`, `> max_score` or `score % score_step <> 0`; `rate_limited` if `p_player` has ≥ 5 rows or the game ≥ 60 rows with `created_at > now() - interval '60 seconds'`; then insert and return `{ "ok": true, "rank": <all-time rank of the new row by score desc, created_at asc>, "is_record": rank = 1 }`. `revoke execute ... from public; grant execute ... to anon, authenticated`
- [x] T007 In the same migration, create `public.get_leaderboard(p_game text, p_period text, p_player uuid, p_limit int default 10, p_offset int default 0) returns jsonb` (`security definer`, `stable`, `set search_path = ''`): clamp `p_limit` to 1–50; rank with `row_number() over (order by score desc, created_at asc)` over rows of `p_game` with `created_at >= period_start(p_period)`; return `{ rows: [{rank, initials, score, created_at, is_mine}], my_best: {rank, initials, score, created_at} | null, has_more }` where `is_mine = player_id = p_player`, `my_best` is the viewer's lowest-rank row (null when `p_player` is null), `has_more` = rows exist beyond `p_offset + p_limit`. Never return `player_id`. Grants as in T006
- [x] T008 In the same migration, create `public.get_game_summary(p_game text, p_player uuid) returns jsonb` (same attributes): `{ record: {initials, score} | null, my_best: <max score for p_player> | null, top10_threshold: <10th all-time score> | null }` with ordering `score desc, created_at asc`. Grants as in T006
- [x] T009 In the same migration, create `public.get_global_records(p_period text, p_player uuid) returns jsonb` (same attributes): for each `game_slug` with rows in the period, its top row (`distinct on (game_slug) ... order by game_slug, score desc, created_at asc`), returned as `{ rows: [{game_slug, initials, score, created_at, is_mine}] }` ordered by `created_at desc`. Grants as in T006
- [x] T010 Apply and verify locally: `npm run db:reset`, then in the local SQL editor run one valid `submit_score` and each failing case from quickstart Scenario 3; confirm `select * from scores` as role `anon` is denied/empty. Then `npm run db:types` to regenerate `lib/supabase/database.types.ts` (never edit by hand)
- [x] T011 [P] Create `lib/player.ts`: `getPlayerId(): string` reads `localStorage["lm-player"]`, creating `crypto.randomUUID()` on first call; if storage throws, keep a module-level in-memory id for the tab. `getLastInitials(): string | null` / `setLastInitials(v: string)` for `lm-initials` (3 chars `^[A-Z0-9]{3}$`, ignore anything else). Every storage access wrapped in try/catch
- [x] T012 [P] In `lib/data.ts`, add `export const acceptsScores = (game: Game) => game.engine !== undefined;` with a comment that the list must match the `leaderboard_games` seed (quickstart Scenario 9). Do not remove sample data yet (each story removes what it replaces)
- [x] T013 Create `lib/leaderboard.ts` exactly per contracts/leaderboard-seam.md: types `Period`, `ScoreRow`, `LeaderboardResult`, `GameSummary`, `GlobalRecord`, `SubmitError`; functions `fetchLeaderboard`, `fetchGameSummary`, `fetchGlobalRecords`, `submitScore`, `qualifies`; constants `periodLabels` (`today: "Hoy"`, `week: "Semana"`, `month: "Mes"`, `all: "Histórico"`) and `submitErrorText` (`unavailable`: "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.", `game_not_accepted`: "Este juego aún no guarda récords.", `invalid_initials`: "Usa tres letras o números.", `blocked_initials`: "Esas iniciales no están permitidas. Prueba otras.", `invalid_score`: "Esta puntuación no es válida.", `rate_limited`: "Demasiados intentos. Espera un momento y vuelve a intentarlo."). Use `getBrowserSupabase()` (null → `unavailable`), typed `rpc` calls, map snake_case to camelCase, read the player id from `lib/player.ts`, return `not-accepted` locally via `acceptsScores(getGame(slug))` without a network call, map exception messages to `SubmitError` (unknown → `unavailable`), and never reject a promise. Depends on T010–T012

**Checkpoint**: `npx tsc --noEmit` passes; the app looks unchanged (nothing uses the seam yet).

---

## Phase 3: User Story 1 – Saving a score at the end of a game (P1) 🎯 MVP

**Goal**: "Guardar récord" stores the score with three initials; failures show a Spanish error with
retry.

**Independent test**: quickstart Scenarios 1–3.

- [x] T014 [US1] In `components/game/GameScreen.tsx`, initialise `initials` from `getLastInitials()` in an effect after mount (default `["_", "_", "_"]`, cursor 0) instead of the hard-coded `["P", "A", "_"]`; disable "Guardar récord" (and ignore Enter) while any slot is `"_"`
- [x] T015 [US1] In `components/game/GameScreen.tsx`, replace the body of `saveRecord` (the `TODO: enviar { slug, initials, score }`) with an async flow: new state `saveStatus: "idle" | "saving" | "error"` and `saveError: SubmitError | null`; on save set `saving`, call `submitScore({ game: slug, initials: initials.join(""), score: finalScore })`; on success `setLastInitials`, `setBest(finalScore)`, `setSaved(true)`, `setState("over")`; on failure set `error` and keep initials and score. Ignore repeated presses while `saving` (one row per press, quickstart Scenario 2)
- [x] T016 [US1] In the `"record"` case of `Overlay` in `components/game/GameScreen.tsx`, show the save states: button text "Guardando…" and disabled while saving; on error show `submitErrorText[error]` in `text-danger` above two buttons, "Reintentar" (calls save again) and "Salir sin guardar" (goes to `"over"` without saving); keep the existing layout and colors otherwise. Pass the new props through `Overlay`'s prop type
- [x] T017 [US1] In `components/game/GameScreen.tsx`, demo-mode games (`!engine`) must never enter `"record"`: in `endGame`, use `"over"` when `engine` is undefined (FR-003)
- [x] T018 [US1] Validate Scenarios 1–3 of `specs/004-game-leaderboard/quickstart.md` at 390 px and 1440 px

**Checkpoint**: a Ladrillazo score saved in one browser is in the `scores` table; failures are recoverable.

---

## Phase 4: User Story 2 – A game's leaderboard on its detail page (P1)

**Goal**: The detail page leaderboard shows real top 10 by period, with empty, próximamente and
unavailable states.

**Independent test**: quickstart Scenario 4.

- [x] T019 [US2] Rewrite `GameLeaderboard` in `components/detail/DetailClient.tsx`: props `{ slug: string; short?: boolean }` (drop `rows`); periods from `["today", "week", "all"]` with `periodLabels`, default `"week"`; on mount and on period change call `fetchLeaderboard(slug, period)` in an effect (ignore stale responses with a cancelled flag). Render: loading → 5 (short) or 10 skeleton rows with the existing row grid and `lm-stripes` placeholder bars; `ok` with rows → existing row markup with `pad2(rank)`, `positionColor(rank - 1)`, `fmt` with "." thousands, `isMine` rows get the pink background and the initials followed by " (tú)"; if `myBest` exists and is not among the shown rows, append it as a final row showing `#${rank}` in pink; `ok` with no rows → "Aún no hay récords. ¡Pon el primero!"; `not-accepted` → "Próximamente: este juego aún no guarda récords."; `unavailable` → "Clasificación no disponible ahora mismo." Short mode shows the top 5
- [x] T020 [US2] In `app/juegos/[slug]/page.tsx`, pass `slug={game.slug}` to both `<GameLeaderboard>` usages and remove `const leaderboard = game.leaderboard ?? gameLeaderboard` and the `gameLeaderboard` import
- [x] T021 [US2] In `lib/data.ts`, delete `gameLeaderboard`, Ladrillazo's `leaderboard` array, the `leaderboard?` field of `Game` and its doc comment; keep `LeaderboardRow` only if still referenced, otherwise delete it
- [x] T022 [US2] Validate Scenario 4 of `specs/004-game-leaderboard/quickstart.md` at 390 px and 1440 px (including the demo game `/juegos/cometa-loca`)

**Checkpoint**: Stories 1 and 2 together give a working save → see loop.

---

## Phase 5: User Story 3 – Record and personal best on the play screen (P2)

**Goal**: The play screen's global record, holder and "Tu récord" come from real scores; initials
are only asked when the score qualifies.

**Independent test**: quickstart Scenario 5.

- [x] T023 [US3] In `components/game/GameScreen.tsx`, remove the props `globalRecord`, `globalHolder`, `personalBest` (and from `Overlay`); add state `summary: GameSummary | null` loaded with `fetchGameSummary(slug)` in a mount effect; derive `best = summary?.status === "ok" ? summary.myBest ?? 0 : 0` (replacing `useState(parseScore(personalBest))`; after a successful save update the summary locally so `best` and the record reflect the new score); in `endGame`, go to `"record"` only when `engine` is set and `qualifies(final, summary)`, else `"over"`
- [x] T024 [US3] In `components/game/GameScreen.tsx`, render the record areas (`HudBox` "TU RÉCORD", "RÉCORD GLOBAL" box and the start overlay line "Récord global … · …") from `summary`: loading → "—"; `ok` with record → score with "." thousands and holder initials; `ok` without record → "Sin récord"; `not-accepted` → "Próximamente"; `unavailable` → "—". "TU RÉCORD" shows "—" when `myBest` is null. The "over" overlay's "Tu récord … · te faltaron …" line only appears when `myBest` is known
- [x] T025 [US3] In `app/juegos/[slug]/jugar/page.tsx`, stop passing `globalRecord`, `globalHolder`, `personalBest`; remove the `top5` holder lookup and the `currentPlayer`/`top5` imports if unused
- [x] T026 [US3] Add a small client leaf `PersonalBest({ slug }: { slug: string })` in `components/detail/DetailClient.tsx` that renders the same `Stat` markup as the detail page ("tu mejor", gold) with `fetchGameSummary(slug)`'s `myBest` ("—" while loading, unavailable, not accepted or null). Move `Stat` to `components/ui.tsx` if needed so both files share it. In `app/juegos/[slug]/page.tsx`, replace `<Stat value={game.personalBest ?? currentPlayer.best} … />` with `<PersonalBest slug={game.slug} />` and drop the now-unused `currentPlayer` import
- [x] T027 [US3] In `lib/data.ts`, delete Ladrillazo's `recordHolder` and `personalBest`, the `Game` fields `personalBest?` and `recordHolder?` with their comments, and `currentPlayer.best`/`score`/`game`/`position`/`delta` if nothing else uses them (keep `handle` and `coins` for `components/Nav.tsx`, with a `TODO` that they arrive with accounts)
- [x] T028 [US3] Validate Scenario 5 of `specs/004-game-leaderboard/quickstart.md` at 390 px and 1440 px

---

## Phase 6: User Story 4 – The Rankings page (P3)

**Goal**: "Rankings" shows real scores: Global (record per game), Por juego (podium + table), and an
Amigos notice.

**Independent test**: quickstart Scenario 6.

- [x] T029 [US4] In `components/rankings/RankingsView.tsx`, switch period state to `Period` (`"today" | "week" | "month" | "all"`, default `"week"`) with `periodLabels` for both the desktop `SegmentedTabs` and the mobile `<select>`; add `game` state (default `"ladrillazo"`) and a Spanish game selector (`<select>` labelled "Juego", options from `games` in `lib/data.ts`, styled like the mobile period select) visible only in "Por juego"
- [x] T030 [US4] In `components/rankings/RankingsView.tsx`, "Por juego" view: call `fetchLeaderboard(game, period, { limit: 20, offset })` in an effect; build the podium from ranks 1–3 (same markup as today: order 2-1-3, colors `#00E5FF`/`#FFD60A`/`#FF2E88` and their glows, initials in the avatar, game name under the initials on desktop, full score on desktop, compact score on mobile — add a `compactScore(n)` helper in `lib/leaderboard.ts`: ≥ 1 000 000 → "1,28M", ≥ 1 000 → "457K", else the number) and the table from rank 4 (`pad2(rank)`, initials via `PlayerInitials`, game name, score, date as `"08 nov"` formatted with `Intl.DateTimeFormat("es", { day: "2-digit", month: "short", timeZone: "America/Bogota" })` without the trailing dot); drop the "LV" badge (no level data). "Cargar más ↓" appends the next 20 rows while `hasMore`, hidden otherwise. Podium slots without a row are not rendered. States: loading skeleton, empty ("Aún no hay récords en este periodo."), `not-accepted` ("Próximamente: este juego aún no guarda récords."), `unavailable` ("Clasificación no disponible ahora mismo.")
- [x] T031 [US4] In `components/rankings/RankingsView.tsx`, "Global" view: `fetchGlobalRecords(period)`; no podium; table rows with the game name (from `getGame(gameSlug)?.name`), holder initials, score and date, newest first; the POS column shows `pad2(index + 1)`; same empty/unavailable states. Make "Global" the default scope as today
- [x] T032 [US4] In `components/rankings/RankingsView.tsx`, "Amigos" view: replace content with the notice "Los amigos llegarán con las cuentas de jugador." styled as the empty state; hide podium, table and "Tu posición"
- [x] T033 [US4] In `components/rankings/RankingsView.tsx`, rebuild the sticky "Tu posición" bar from data: in "Por juego" use `myBest` (rank `#N`, "Tú · <initials>", game name, score, date); in "Global" show it only when some row `isMine` (first such row); hide the bar otherwise. Remove the "▲ N esta semana" delta and every `currentPlayer` reference in this file
- [x] T034 [US4] In `lib/data.ts`, delete `podium`, `rankingTable` and the `RankRow` fields only they use; keep `top5` (home page, out of scope) with a `TODO: sustituir por get_global_records` (research R7)
- [x] T035 [US4] Validate Scenario 6 of `specs/004-game-leaderboard/quickstart.md` at 390 px and 1440 px

---

## Phase 7: Polish & cross-cutting

- [x] T036 [P] Add `TODO` markers in `lib/data.ts` on `Game.record` and `top5` noting they remain sample data until the catalog moves to the backend (research R7)
- [x] T037 [P] Update `CLAUDE.md`: in Architecture, document `lib/leaderboard.ts` (the only score access), `lib/player.ts` (`lm-player`, `lm-initials`), that leaderboards are read client-side, and that `Game` no longer has `leaderboard`/`personalBest`/`recordHolder`; in Supabase, replace "no screen reads from it yet" with the leaderboard exception and note the `scores` access model (RLS, no policies, `SECURITY DEFINER` functions)
- [x] T038 Search the repo for leftover sample names on detail, play and Rankings code paths (`kaiser_88`, `luzbel.exe`, `pixel_pao`) and for imports of deleted exports; fix any hit
- [x] T039 Run the gates: `npm run lint`, `npx tsc --noEmit`, `npm run format:check`, `npm run build` (with `.env.local`) — all must pass
- [x] T040 Validate Scenarios 7–9 of `specs/004-game-leaderboard/quickstart.md` (build without the `NEXT_PUBLIC_SUPABASE_*` vars, storage blocked, seed matches `engine` games)
- [x] T041 After PR review only: `npm run db:push -- --dry-run`, then `npm run db:push` to apply the migration to the remote project, and confirm with `npm run db:check` (applied 2026-12-01 through the session pooler, `SUPABASE_DB_URL`)

---

## Dependencies & Execution Order

### Phase dependencies

- Setup (T001–T002) → Foundational (T003–T013) → user stories → Polish.
- T003–T009 edit the same migration file: run them in order. T011 and T012 can run alongside them.
  T013 needs T010 (generated types), T011 and T012.

### User story dependencies

- **US1** (save): needs Foundational only.
- **US2** (detail): needs Foundational only; meaningful data comes from US1 or seeded rows.
- **US3** (play screen record): needs Foundational; touches `GameScreen.tsx` like US1, so run after
  US1 to avoid conflicts.
- **US4** (Rankings): needs Foundational only; independent of US1–US3 files.

### Within each story

Tasks touching the same file run in order; data cleanup in `lib/data.ts` (T021, T027, T034) comes
after its consumers stop using the removed exports.

## Parallel Opportunities

- T011 ∥ T012 ∥ the migration tasks.
- After Foundational: US2 (`DetailClient.tsx`, detail `page.tsx`) ∥ US4 (`RankingsView.tsx`) ∥ US1
  (`GameScreen.tsx`). The `lib/data.ts` cleanups (T021, T027, T034) are small and must be merged one
  after another.
- T036 ∥ T037.

## Parallel Example: after Phase 2

```text
Developer A: T014 → T015 → T016 → T017 (US1, GameScreen.tsx) then T023 → T024 → T025 (US3)
Developer B: T019 → T020 → T021 (US2)
Developer C: T029 → T030 → T031 → T032 → T033 (US4)
```

## Implementation Strategy

### MVP first

Phases 1–2, then US1 + US2 (both P1): players can save a score and see it on the detail page.
Validate Scenarios 1–4 and stop to review.

### Incremental delivery

1. Setup + Foundational → schema, functions and seam ready (no visible change).
2. US1 → scores are saved.
3. US2 → detail page shows them (MVP).
4. US3 → play screen record and qualification rules.
5. US4 → Rankings page.
6. Polish → docs, gates, remote push after review.

## Notes

- 41 tasks. Remote migration push (T041) happens only after the PR is reviewed.
- Commit the migration together with the regenerated `database.types.ts`.

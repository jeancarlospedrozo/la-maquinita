-- La Culebrita (feature 006): juego que se puede ganar; máximo exacto 26.650 = niveles 1–9
-- (4.500) + 207 frutas a nivel 10 (20.700) + 29 frutas doradas (1.450). Paso 10: cada fruta vale
-- 10 × nivel y la dorada 50.
insert into public.leaderboard_games (slug, max_score, score_step)
values ('la-culebrita', 26650, 10);

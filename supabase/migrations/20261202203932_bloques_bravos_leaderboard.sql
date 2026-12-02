-- Bloques Bravos (feature 005): juego sin fin; tope de marcador 999.999 (≈ 310 líneas solo con
-- tetris, puntuación ≈ 10·N² + 90·N). El motor nunca supera el tope. Paso 1 porque la bajada
-- suave suma de 1 en 1.
insert into public.leaderboard_games (slug, max_score, score_step)
values ('bloques-bravos', 999999, 1);

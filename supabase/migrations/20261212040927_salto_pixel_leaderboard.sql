-- Salto Pixel (feature 009): cota 11.250 = plataformas 5 × 40 × 10 (2.000) + monedas 5 × 10 × 50
-- (2.500) + bonus de tramo 250 × (1+…+5) (3.750) + 3 vidas × 1.000 (3.000). Las plataformas de
-- salida y de rescate no puntúan. Paso 10: todos los incrementos son múltiplos de 10.
insert into public.leaderboard_games (slug, max_score, score_step)
values ('salto-pixel', 11250, 10);

-- Cometa Loca (feature 007): cota superior estricta 17.550 = asteroides 39 por tamaño × (10+20+30)
-- × 5 (11.700) + chatarra 45 × 10 × 5 (2.250) + bonus de olas 100 × (1+…+6) (2.100) + 3 vidas ×
-- 500 (1.500). Paso 10: todos los incrementos son múltiplos de 10.
insert into public.leaderboard_games (slug, max_score, score_step)
values ('cometa-loca', 17550, 10);

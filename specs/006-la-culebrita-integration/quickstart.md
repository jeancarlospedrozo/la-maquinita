# Quickstart: La Culebrita Integration

**Feature**: [spec.md](./spec.md) · **Data model**: [data-model.md](./data-model.md) ·
**Contract**: [contracts/engine.md](./contracts/engine.md)

There is no test suite: these are manual checks at 390 px and 1440 px, plus the quality gates.
Values: slug `la-culebrita`, name "La Culebrita", `max_score` 26 650, `score_step` 10.

## Prerequisites

```bash
npm install
npm run db:start && npm run db:reset   # local Supabase (Docker) with the new migration
npm run dev                            # http://localhost:3000
```

`.env.local` points to the local stack (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`,
publishable key from `npm run db:status`).

## Scenario 1 – Play the real game (desktop 1440 px)

1. `/juegos/la-culebrita` → controls panel shows exactly 3 rows: "← ↑ ↓ →" Girar (o W A S D);
   "ESPACIO" Acelerar (mantener); "P" Pausa. Press **▶ JUGAR**.
2. Loading bar fills, then "LA CULEBRITA / PRESS START". Pressing Space starts the game and the
   snake (3 cells, left half, middle row) moves right at once; a quick Space tap does not
   accelerate.
3. ← ↑ ↓ → and W A S D turn; a 180° turn is ignored; ↑ then ← pressed within one step makes a
   U-turn over two steps; holding an arrow does not queue extra turns. Game keys never scroll the
   page.
4. Holding Space doubles the speed; releasing it returns to normal. Score unaffected.
5. Each fruit: +10 × level, the snake grows one cell, a new fruit appears on a free cell. HUD
   (score, NIVEL) updates at once; no VIDAS or LÍNEAS box.
6. The 10th fruit is worth 10, then NIVEL 2, the snake is faster, and a golden fruit appears. It
   blinks during its last 1.5 s and disappears after 5 s; eating it adds 50 and the snake does
   not grow.
7. Hit a wall → the snake stops, its head flashes red for 1 s, then the portal's end screen. Same
   for biting its own body. Moving into the cell the tail is leaving does **not** crash.
8. No text is ever drawn on the grid.

## Scenario 2 – Cabinet controls

1. **P**, **Escape** and **II Pausa** freeze the snake; **Continuar** resumes at the same spot
   (10 times in a row). Pause while a golden fruit is shown for 10 s → on resume it still has the
   same time left.
2. Pause during the 1-s final moment → it freezes; resume → it completes, then the end screen.
3. Switch tabs 5 s and return → paused, nothing advanced; acceleration released.
4. No **♪ Sonido** button. **⤢ Pantalla completa** keeps 4:3, grid sharp. **↻ Reiniciar** starts a
   fresh game (3 cells, 0 points, NIVEL 1), also during the final moment (no end screen for the
   discarded game).

## Scenario 3 – End of game and saving a score

1. Empty leaderboard: finish a game with score > 0 → "¡NUEVO RÉCORD!", "Guardar récord" disabled
   while a slot shows "_". Save `ABC` → confirmation → "GAME OVER".
2. Reload, and open in another browser: record `ABC` with the score on the play screen and the
   detail page; "Tu récord" matches in the first browser only.
3. With ≥ 10 entries, a score below your best and below the 10th asks for no initials.
4. Stop the local stack mid-save → Spanish error, "Reintentar" saves once after restoring it.
5. Victory: not practical to reach by hand (300 cells). Verify by code review that a full board
   sets `won: true`, flashes the snake gold for 1 s, and the portal shows "¡VICTORIA!" (or the
   record screen); see research R5/R7.

## Scenario 4 – Server-side limits

From the SQL editor of the local stack, `submit_score` for `la-culebrita` with `26660`, `-10` and
`25` (not a multiple of 10): each fails with `invalid_score`; `select count(*) from scores` is
unchanged. `26650` is accepted.

## Scenario 5 – Leaderboards

1. `/juegos/la-culebrita`: "Hoy", "Semana", "Histórico" filter correctly, highest first, top 3 in
   gold/cyan/pink, own rows marked "tú".
2. `/rankings` → "Por juego" → La Culebrita: podium, table, period filters. "Global" lists
   La Culebrita's record.
3. Ladrillazo and Bloques Bravos leaderboards unchanged; demo games still show "próximamente".
4. Consistency: `select slug from leaderboard_games` = `ladrillazo`, `bloques-bravos`,
   `la-culebrita` = the games with `engine` in `lib/data.ts`.

## Scenario 6 – Phone (390 px, touch emulation)

1. `/juegos/la-culebrita/jugar`: the 4:3 grid is fully visible above the touch pad, no page
   scroll.
2. The pad shows ◀ ▲ ▼ ▶ and A, no B. A tap on A at "PRESS START" starts the game.
3. Taps on ◀ ▲ ▼ ▶ turn (same 180°/queue rules). Holding A accelerates; releasing A, or sliding
   the finger off it, stops accelerating.
4. Eat 10 fruits with touch only. Detail page on mobile: "Táctil: cruceta para girar, mantén A
   para acelerar."
5. No credit line under the game.

## Scenario 7 – Edge cases

1. No assets are requested (Network panel: nothing under `/games/`); the error screen never
   appears. `public/games/snake-assets/` no longer exists.
2. **← Salir** mid-game → no loop or listener survives (Performance panel idle).
3. Resize/rotate mid-game → grid rescales, state kept. CPU throttling 6× → the snake never skips
   a cell or passes through itself; ~60 fps without throttling.
4. Reduced motion (DevTools → Rendering → `prefers-reduced-motion: reduce`): the golden fruit
   turns half-transparent instead of blinking; on a crash the head stays solid red for 1 s;
   nothing blinks or flashes.

## Scenario 8 – Portal rules

1. Instant navigation: `npm run build && npx next start`, open the game from the catalog and press
   **▶ JUGAR** → skeletons appear at once (development does not prefetch).
2. Detail page at 390 and 1440 px: "La Culebrita" fully visible, no horizontal scroll; the page
   stays within 1440 px.
3. Language: every state of the play screen (loading, start, pause, game over, record, victory)
   has no English except "PRESS START", "GAME OVER", "INSERT COIN TO CONTINUE".
4. Backend off: without the `NEXT_PUBLIC_SUPABASE_*` vars, the build passes, the game plays,
   leaderboards show "no disponible" and saving reports an error.
5. Contract v2.1 touched the A button: on Ladrillazo, A still launches / continues; on Bloques
   Bravos, A still hard-drops; both still start the game from "PRESS START" (run 005's quickstart
   touch scenario).

## Scenario 9 – Quality gates

```bash
npm run lint && npx tsc --noEmit && npm run format:check && npm run build
```

All pass; the build prerenders `/juegos/la-culebrita` and `/juegos/la-culebrita/jugar`.

## Release step (after PR review)

```bash
npm run db:push -- --dry-run   # only the new la_culebrita_leaderboard migration is pending
npm run db:push
```

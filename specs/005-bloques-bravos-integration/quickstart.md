# Quickstart: Bloques Bravos Integration

**Feature**: [spec.md](./spec.md) · **Contract**: [contracts/engine.md](./contracts/engine.md) ·
**Limits**: [data-model.md](./data-model.md#leaderboard-limits-database)

Manual checks at 390 px and 1440 px plus the quality gates (there is no test suite).
Values: slug `bloques-bravos`, `max_score` 999999, `score_step` 1.

## Prerequisites

```bash
npm install
npm run db:start && npm run db:reset   # local Supabase (Docker) with the new migration
npm run dev                            # http://localhost:3000
```

`.env.local` points to the local stack (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`,
publishable key from `npm run db:status`). Restore the remote values afterwards.

## Scenario 1 – Play the real game (desktop 1440 px)

1. `/juegos/bloques-bravos` → controls panel has exactly 3 rows: "← → ↓ Mover · bajar rápido",
   "↑ X P Rotar · Pausa", "ESPACIO Caída instantánea". Description mentions the tuerca. Press
   **▶ JUGAR** and time it: the first piece falls in under 10 s (SC-001).
2. Loading bar fills, tip about the tuerca, then "BLOQUES BRAVOS / PRESS START". Start with
   Space: the first piece is **not** hard-dropped.
3. HUD: PUNTUACIÓN 000.000, LÍNEAS 000, NIVEL 01; no VIDAS box. Right column CONTROLES shows the
   3 hud lines.
4. ← → move one column (held: repeats); ↑ and X rotate once per press (held: no repeat); near a
   wall the piece shifts up to 2 columns to rotate; ↓ moves one row and adds 1 point; Space drops
   to the ghost position and adds 2 × rows. Arrows and Space never scroll the page.
5. The ghost piece shows the landing spot; the next piece is visible in the side column; no text
   on the canvas.
6. Clear 1, 2, 3 and 4 lines at level 1 → +100, +300, +500, +800. Reach 10 lines → NIVEL 02 and
   faster fall; the next clears score × 2. A clear crossing 10 lines uses the previous level.
7. Lock a tuerca → its centre stays empty.
8. Stack to the top → "GAME OVER" (never "¡VICTORIA!").

## Scenario 2 – Cabinet controls

1. **P**, **Escape** and **II Pausa** freeze the piece; **Continuar** resumes at the same spot
   (10 times in a row); pausing 5 s never makes the piece fall on resume.
2. Switch tabs 5 s and return → paused, nothing advanced.
3. No "♪ Sonido" button (desktop row and mobile top bar). **⤢ Pantalla completa**: whole board
   and next piece visible, undistorted. **↻ Reiniciar**: empty board, 0 / 0 / 01.

## Scenario 3 – End of game and saving a score

1. Empty leaderboard: finish a game with score > 0 → "¡NUEVO RÉCORD!", "Guardar récord" disabled
   while a slot shows "_". Save `ABC` → "GAME OVER" with "¡Récord guardado!".
2. Reload, and open in another browser: record `ABC` on the play screen and the detail page;
   "Tu récord" matches in the first browser only.
3. With ≥ 10 entries, a score below your best and below the 10th asks for no initials.
4. Stop the local stack mid-save → Spanish error, "Reintentar" saves once after restoring it.
5. Score cap: temporarily lower the cap constant in `lib/games/bloques-bravos/pieces.ts`
   (e.g. to 500), play past it and check the score stops at the cap while lines and level keep
   growing, then revert. Saving `999999` itself is covered in Scenario 4.

## Scenario 4 – Server-side limits

SQL editor of the local stack: `submit_score('bloques-bravos', 'ABC', 1000000, gen_random_uuid())`
and `-1` fail with `invalid_score`; `select count(*) from scores` unchanged; `999999` is accepted.
(Step 1: no "not a multiple" case.)

## Scenario 5 – Leaderboards

1. `/juegos/bloques-bravos`: "Hoy", "Semana", "Mes", "Histórico" filter correctly, highest first,
   top 3 in gold/cyan/pink, own rows marked "tú"; empty state "Aún no hay récords. ¡Pon el
   primero!" (no "próximamente").
2. `/rankings` → "Por juego" → Bloques Bravos: podium, table, period filters. "Global" lists its
   record.
3. Ladrillazo and every demo game behave as before ("próximamente" for demos).
4. `select slug from leaderboard_games` = `ladrillazo`, `bloques-bravos` = games with `engine`.

## Scenario 6 – Phone (390×844, touch emulation)

1. `/juegos/bloques-bravos/jugar`: 3:4 screen; board, next piece and touch pad visible together
   without page scroll.
2. Pad shows ◀ ▶ ▲ ▼ and A, no B. Hold ◀/▶ → moves once, then repeats; release (or slide off) →
   stops. Tap ▲ → rotates once. Hold ▼ → keeps soft-dropping (+1/row). Tap A → hard drop.
   A on "PRESS START" starts the game.
3. Detail page on mobile: "Táctil: ◀ ▶ mover, ▲ rotar, ▼ bajar, A caída instantánea."

## Scenario 7 – Edge cases

1. Hold → and switch window (blur) → movement stops; on return nothing is held.
2. **← Salir** mid-game → no loop or listener survives (Performance panel idle).
3. Resize/rotate mid-game → field rescales, state kept; CPU throttling 6× → gravity and repeat
   still correct; ~60 fps without throttling.
4. Image/sound blocking: not applicable (no assets); the error screen never appears.

## Scenario 8 – Portal rules and Ladrillazo regression

1. Instant navigation: `npm run build && npx next start`, click Bloques Bravos in the catalog and
   press **▶ JUGAR** → skeletons appear at once.
2. Detail page at 390 and 1440 px: title fully visible, no horizontal scroll, page ≤ 1440 px.
3. Language: every play-screen state has no English except "PRESS START", "GAME OVER",
   "INSERT COIN TO CONTINUE".
4. Backend off (no `NEXT_PUBLIC_SUPABASE_*`): build passes, the game plays, leaderboards show
   "no disponible", saving reports an error.
5. Contract generalized: run `specs/002-arkanoid-integration/quickstart.md` scenarios 1–4 and
   `specs/004-game-leaderboard/quickstart.md` on Ladrillazo: 4:3 on mobile, ◀ ▶ + A only, hearts
   - level, "PULSA ESPACIO…" and "NIVEL N COMPLETADO" notices, ♪ Sonido works, ¡VICTORIA!
     unchanged.
6. A demo game (e.g. `/juegos/cometa-loca/jugar`): 3:4 placeholder, simulated score/lives,
   ▲▼ and B shown per its `pad`, Sonido shown.

## Scenario 9 – Quality gates

```bash
npm run lint && npx tsc --noEmit && npm run format:check && npm run build
```

All pass; the build prerenders `/juegos/bloques-bravos` and `/juegos/bloques-bravos/jugar`.

## Release step (after PR review)

```bash
npm run db:push -- --dry-run   # only <timestamp>_bloques_bravos_leaderboard is pending
npm run db:push
```

# Quickstart: Cometa Loca Integration

**Feature**: [spec.md](./spec.md) · **Data model**: [data-model.md](./data-model.md) ·
**Contract**: [contracts/engine-entry.md](./contracts/engine-entry.md)

There is no test suite: these are manual checks at 390 px and 1440 px, plus the quality gates.
Values: slug `cometa-loca`, name "Cometa Loca", `max_score` 17 550, `score_step` 10.

## Prerequisites

```bash
npm install
npm run db:start && npm run db:reset   # local Supabase (Docker) with the new migration
npm run dev                            # http://localhost:3000
```

`.env.local` points to the local stack (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`,
publishable key from `npm run db:status`).

## Scenario 1 – Play the real game (desktop 1440 px)

1. `/juegos/cometa-loca` → controls panel shows exactly 3 rows: "← ↑ ↓ →" Mover la nave (o W A S
   D); "ESPACIO" Disparar (mantener); "X P" Escudo · Pausa. Press **▶ JUGAR**.
2. Loading bar fills, then "COMETA LOCA / PRESS START". Pressing Space starts the game; a quick
   Space tap does not fire. The ship is centred near the bottom; full shield gauge (5 lit
   segments, top-right); 1 lit multiplier dot (top-left); HUD 0 points, 3 VIDAS, NIVEL 1.
3. Arrows and W A S D move in 8 directions; ← and → together cancel; the ship never leaves the
   field. Game keys never scroll the page.
4. Holding Space fires every ~160 ms, never more than 4 shots on screen; releasing stops firing.
   Holding Space from "PRESS START" starts firing only after the key repeat kicks in.
5. Small / medium / large asteroids break after 1 / 2 / 3 hits (cracks appear per hit) and add
   10 / 20 / 30 × multiplier. Shots pass through scrap.
6. Collect scrap: +10 × multiplier (multiplier before the piece), a gauge segment fills, the
   multiplier dots go 1, 1, 2, 2, 3, 3, 4, 4, 5. Let a piece fall out → dots back to 1.
7. Gauge full → **X** shows the cyan ring for 2 s, gauge empties; asteroids touching it break
   without points. With the gauge not full, X does nothing.
8. Take a hit → VIDAS − 1, the ship blinks for 2 s and asteroids pass through it; chain resets.
9. After 30 s → +100 and NIVEL 2; objects already falling keep their speed; new ones fall faster.
   The last ~2 s of each wave spawn nothing.
10. Lose the third life → the ship bursts in red for 1 s, then the portal's end screen.
11. No text is ever drawn on the field.

## Scenario 2 – Cabinet controls

1. **P**, **Escape** and **II Pausa** freeze everything; **Continuar** resumes at the same spot (10
   times in a row). Pause with the shield active and wait 10 s → on resume the shield has the
   same time left; same for the recovery blink and the wave timer.
2. Pause during the 1-s final moment → it freezes; resume → it completes, then the end screen.
3. Switch tabs 5 s and return → paused, nothing advanced; held movement and fire released.
4. No **♪ Sonido** button. **⤢ Pantalla completa** keeps 4:3, field sharp. **↻ Reiniciar** starts a
   fresh game (0 points, 3 VIDAS, NIVEL 1, full gauge), also during the final moment (no end
   screen for the discarded game).

## Scenario 3 – End of game, victory and saving a score

1. Empty leaderboard: finish a game with score > 0 → "¡NUEVO RÉCORD!", "Guardar récord" disabled
   while a slot shows "_". Save `ABC` → confirmation → "GAME OVER".
2. Reload, and open in another browser: record `ABC` with the score on the play screen and the
   detail page; "Tu récord" matches in the first browser only.
3. With ≥ 10 entries, a score below your best and below the 10th asks for no initials.
4. Stop the local stack mid-save → Spanish error, "Reintentar" saves once after restoring it.
5. Victory: survive six waves (about 3 min; the shield helps) → +600 wave bonus and +500 per life
   left, the ship flashes gold for 1 s, then "¡VICTORIA!" (or the record screen). The whole run
   takes 3 min of play. If not practical by hand, verify by code review (research R5/R8) that the
   end of wave 6 adds the bonuses, flashes gold and reports `won: true`.

## Scenario 4 – Server-side limits

From the SQL editor of the local stack, `submit_score` for `cometa-loca` with `17560`, `-10` and
`25` (not a multiple of 10): each fails with `invalid_score`; `select count(*) from scores` is
unchanged. `17550` is accepted.

## Scenario 5 – Leaderboards

1. `/juegos/cometa-loca`: "Hoy", "Semana", "Histórico" filter correctly, highest first, top 3 in
   gold/cyan/pink, own rows marked "tú"; empty state "Aún no hay récords. ¡Pon el primero!"
   instead of "próximamente".
2. `/rankings` → "Por juego" → Cometa Loca: podium, table, period filters. "Global" lists Cometa
   Loca's record.
3. Ladrillazo, Bloques Bravos and La Culebrita leaderboards unchanged; demo games still show
   "próximamente".
4. Consistency: `select slug from leaderboard_games` = `ladrillazo`, `bloques-bravos`,
   `la-culebrita`, `cometa-loca` = the games with `engine` in `lib/data.ts`.

## Scenario 6 – Phone (390 px, touch emulation)

1. `/juegos/cometa-loca/jugar`: the 4:3 field is fully visible above the touch pad, no page
   scroll.
2. The pad shows ◀ ▲ ▼ ▶, A and B. A tap on A at "PRESS START" starts the game.
3. Holding ◀ ▲ ▼ ▶ moves the ship; releasing, or sliding the finger off, stops it. Holding A fires;
   releasing stops. Tapping B with a full gauge activates the shield.
4. Finish wave 1 with touch only. Detail page on mobile: "Táctil: cruceta para mover, mantén A para
   disparar, B escudo."
5. No credit line under the game.

## Scenario 7 – Edge cases

1. No assets are requested (Network panel: nothing under `/games/`); the error screen never
   appears.
2. **← Salir** mid-game → no loop or listener survives (Performance panel idle).
3. Resize/rotate mid-game → field rescales, state kept. CPU throttling 6× → shots never pass
   through an asteroid; ~60 fps without throttling.
4. Reduced motion (DevTools → Rendering → `prefers-reduced-motion: reduce`): stars and asteroids
   do not rotate or scroll; the recovering ship is half-transparent instead of blinking; on the
   final hit the ship stays solid red for 1 s (no burst); nothing blinks or flashes.
5. Lose the last life in the same instant wave 6 ends (code review, research R4): the game is lost
   and no bonus is added.

## Scenario 8 – Portal rules

1. Instant navigation: `npm run build && npx next start`, open the game from the catalog and press
   **▶ JUGAR** → skeletons appear at once (development does not prefetch).
2. Detail page at 390 and 1440 px: "Cometa Loca" fully visible, no horizontal scroll; the page
   stays within 1440 px.
3. Language: every state of the play screen (loading, start, pause, game over, record, victory) has
   no English except "PRESS START", "GAME OVER", "INSERT COIN TO CONTINUE".
4. Backend off: without the `NEXT_PUBLIC_SUPABASE_*` vars, the build passes, the game plays,
   leaderboards show "no disponible" and saving reports an error.
5. Home: featured "Récord global" 12.480 and the new description; "Top 5" order ends with
   kaiser_88 · Cometa Loca · 15.880; detail achievements show "Leyenda · Supera 15.000 pts".
6. The contract was not generalized and `GameScreen.tsx` is unchanged: a quick run of Ladrillazo,
   Bloques Bravos and La Culebrita (start, a few seconds of play, pause, restart, touch pad) still
   behaves as before.

## Scenario 9 – Quality gates

```bash
npm run lint && npx tsc --noEmit && npm run format:check && npm run build
```

All pass; the build prerenders `/juegos/cometa-loca` and `/juegos/cometa-loca/jugar`.

## Release step (after PR review)

```bash
npm run db:push -- --dry-run   # only the new cometa_loca_leaderboard migration is pending
npm run db:push
```

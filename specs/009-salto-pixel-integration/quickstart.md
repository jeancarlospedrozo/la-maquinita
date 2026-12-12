# Quickstart: Salto Pixel Integration

**Feature**: [spec.md](./spec.md) · **Data model**: [data-model.md](./data-model.md) ·
**Contract**: [contracts/engine-entry.md](./contracts/engine-entry.md)

There is no test suite: these are manual checks at 390 px and 1440 px, plus the quality gates.
Values: slug `salto-pixel`, name "Salto Pixel", `max_score` 11 250, `score_step` 10.

## Prerequisites

```bash
npm install
npm run db:start && npm run db:reset   # local Supabase (Docker) with the new migration
npm run dev                            # http://localhost:3000
```

`.env.local` points to the local stack (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`,
publishable key from `npm run db:status`).

## Scenario 1 – Play the real game (desktop 1440 px)

1. `/juegos/salto-pixel` → controls panel shows exactly 3 rows: "← → A D" Moverse (mantener);
   "ESPACIO" Salto extra (uno en el aire); "P" Pausa. Duration "< 3 min", record 8.640, new
   description. Press **▶ JUGAR**.
2. Loading bar fills, then "SALTO PIXEL / PRESS START". The 3:4 field sits centred in the 4:3
   screen with dark side bands. Pressing Space starts the game and does **not** spend the extra
   jump. HUD: 0 points, 3 VIDAS, NIVEL 1. The pixel rests on the wide starting platform, then
   bounces at once.
3. The pixel bounces by itself (≈ 150 px of 600). ← → and A D steer it at a constant speed; both
   together cancel. Leaving through one side brings it back through the other. Game keys never
   scroll the page.
4. Land on a new platform → +10; land on it again → nothing; landing on the starting platform
   never scores. Touch a coin → +50.
5. In the air, Space → a second jump from where the pixel is; a second Space before landing does
   nothing; landing gives it back. Holding Space does not repeat.
6. Platforms are solid only from above (the pixel rises through them).
7. Rise above stage 1's dashed border → +250 and NIVEL 2. From stage 2: fragile platforms (violet,
   notched) crumble after one bounce; moving platforms (lime, chevrons) slide and turn at the
   edges; springs (coil) send the pixel ≈ 300 px up.
8. Fall below the bottom edge → VIDAS − 1; a blinking platform appears centred near the bottom with
   the pixel already bouncing on it; after 2 s it vanishes. It never scores.
9. In stage 4 and 5 the view rises by itself (slowly in 4, faster in 5); staying low costs a
   life. While the rescue platform blinks the view does not rise by itself.
10. Lose the third life → 1-s final moment (pixel at the bottom edge, X eyes, no text), then the
    portal's end screen.
11. Reach the monitor at the top of stage 5 → +1 250 and +1 000 per life left, the pixel enters
    the lit screen for 1 s, then the victory screen.
12. Restart 20 games and climb at least stage 1 in each using normal bounces only: no stage is
    ever impossible (SC-009). Different positions every game.

## Scenario 2 – Cabinet controls

1. **P**, **Escape** and **II Pausa** freeze the game (including the rescue blink and the rising
   view); **Continuar** resumes at the same spot (10 times in a row).
2. Switch tabs 5 s and return → paused, nothing advanced.
3. No **♪ Sonido** button. **⤢ Pantalla completa** keeps the whole 3:4 field visible and sharp;
   **↻ Reiniciar** starts a fresh game, also during the 1-s final moment (the ended game reports
   nothing).
4. No credit line under the game area.

## Scenario 3 – End of game and saving a score

1. Empty leaderboard: finish a game with score > 0 → "¡NUEVO RÉCORD!", "Guardar récord" disabled
   while a slot shows "_". Save `ABC` → confirmation → "GAME OVER" (or "¡VICTORIA!").
2. Reload, and open in another browser: record `ABC` with the score on the play screen and the
   detail page; "Tu récord" matches in the first browser only.
3. With ≥ 10 entries, a score below your best and below the 10th asks for no initials.
4. Stop the local stack mid-save → Spanish error, "Reintentar" saves once after restoring it.

## Scenario 4 – Server-side limits

From the SQL editor of the local stack, `submit_score` for `salto-pixel` with `11260`, `-1` and
`11255`: each fails with `invalid_score`; `select count(*) from scores` is unchanged. `11250` is
accepted.

## Scenario 5 – Leaderboards

1. `/juegos/salto-pixel`: "Hoy", "Semana", "Histórico" filter correctly, highest first, top 3 in
   gold/cyan/pink, own rows marked "tú"; empty state "Aún no hay récords. ¡Pon el primero!"
   instead of "próximamente".
2. `/rankings` → "Por juego" → Salto Pixel: podium, table, period filters. "Global" lists Salto
   Pixel's record.
3. Every other engine game and every demo game still behaves as before ("próximamente" for
   demos).
4. Consistency: `select slug from leaderboard_games` equals the 5 games with `engine` in
   `lib/data.ts`.

## Scenario 6 – Skins

1. Start screen: "Aspecto" Clásico / Neón / Retro, Clásico selected by default; choosing never
   starts a game.
2. Clásico: pink pixel, cyan and lime platforms, gold coins on dark ink, soft glow. Neón:
   brighter, stronger glow. Retro: black, cyan, magenta and white only, no glow; every platform
   kind, the pixel, coins and the monitor stay distinguishable.
3. Pick Retro, reload → still Retro for Salto Pixel; the other games keep their own choice.
4. Change the skin on the end screen and play again → the new skin applies without reloading.

## Scenario 7 – Phone (390 px, touch emulation)

1. `/juegos/salto-pixel/jugar` at 390×844: the 3:4 field is fully visible above the touch pad, no
   page scroll.
2. The pad shows ◀ ▶ and A only (no ▲ ▼, no B). Holding ◀/▶ moves while held and stops on release
   (also when the finger slides off). Tapping A in the air is the extra jump; A on "PRESS START"
   starts the game.
3. Detail page on mobile: "Táctil: ◀ ▶ para moverte, A para el salto extra."
4. Finish stage 1 using touch only, with one extra jump.

## Scenario 8 – Edge cases

1. **← Salir** mid-game → no loop or listener survives (Performance panel idle).
2. Resize/rotate mid-game → field rescales, state kept. CPU throttling 6× → the pixel never falls
   through a platform it lands on; ~60 fps without throttling.
3. Window loses focus with ← held → movement stops.
4. Reduced motion (DevTools → Rendering → `prefers-reduced-motion: reduce`): the rescue platform
   is half-transparent instead of blinking, coins do not spin, the landing squash is gone and the
   final moment is steady; bouncing, moving platforms and the rising view are unchanged.

## Scenario 9 – Portal rules

1. Instant navigation: `npm run build && npx next start`, click the game from the catalog and
   press **▶ JUGAR** → skeletons appear at once (development does not prefetch).
2. Detail page at 390 and 1440 px: title fully visible, no horizontal scroll, controls panel 3
   rows.
3. Language: every state of the play screen (loading, start, pause, game over, record, victory)
   has no English except "PRESS START", "GAME OVER", "INSERT COIN TO CONTINUE"; ARIA "Juego Salto
   Pixel", "A · salto extra".
4. Backend off: without the `NEXT_PUBLIC_SUPABASE_*` vars, the build passes, the game plays,
   leaderboards show "no disponible" and saving reports an error.
5. Regression (contract not generalized, spot check): one game each of Ladrillazo, Bloques
   Bravos, La Culebrita and Cometa Loca on desktop and on the touch pad, including their held
   inputs, behaves as before.

## Scenario 10 – Quality gates

```bash
npm run lint && npx tsc --noEmit && npm run format:check && npm run build
```

All pass; the build prerenders `/juegos/salto-pixel` and `/juegos/salto-pixel/jugar`.

## Release step (after PR review)

```bash
npm run db:push -- --dry-run   # only the new salto_pixel_leaderboard migration is pending
npm run db:push
```

# Verification template

Build the feature's `quickstart.md` from this template, replacing `<slug>`, `<Nombre>`,
`<max_score>`, `<score_step>` and the controls with the game's real values. Drop scenarios that
don't apply (e.g. victory for an endless game) and say why. There is no test suite: these are
manual checks at 390 px and 1440 px, plus the quality gates.

## Prerequisites

```bash
npm install
npm run db:start && npm run db:reset   # local Supabase (Docker) with the new migration
npm run dev                            # http://localhost:3000
```

`.env.local` points to the local stack (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`,
publishable key from `npm run db:status`).

## Scenario 1 – Play the real game (desktop 1440 px)

1. `/juegos/<slug>` → controls panel shows the game's rows (≤ 3), Spanish only. Press
   **▶ JUGAR**.
2. Loading bar fills, then "<NOMBRE> / PRESS START". The key that starts does not also trigger
   an in-game action.
3. Every control works with keyboard and mouse as specified; game keys never scroll the page.
4. Scoring matches the reference rule by rule; the HUD updates at the same moment.
5. Every level / phase transition shows the portal notice (no text drawn on the canvas).

## Scenario 2 – Cabinet controls

1. **P**, **Escape** and **II Pausa** freeze the game; **Continuar** resumes at the same spot
   (10 times in a row).
2. Switch tabs 5 s and return → paused, nothing advanced.
3. **♪ Sonido** off/on; **⤢ Pantalla completa** keeps the aspect and pointer alignment;
   **↻ Reiniciar** starts a fresh session.

## Scenario 3 – End of game and saving a score

1. Empty leaderboard: finish a game with score > 0 → "¡NUEVO RÉCORD!", "Guardar récord"
   disabled while a slot shows "_". Save `ABC` → confirmation → "GAME OVER" (or "¡VICTORIA!").
2. Reload, and open in another browser: record `ABC` with the score on the play screen and the
   detail page; "Tu récord" matches in the first browser only.
3. With ≥ 10 entries, a score below your best and below the 10th asks for no initials.
4. Stop the local stack mid-save → Spanish error, "Reintentar" saves once after restoring it.

## Scenario 4 – Server-side limits

From the SQL editor of the local stack, `submit_score` for `<slug>` with `<max_score> + 1`,
`-1`, and a score that is not a multiple of `<score_step>` (skip if the step is 1): each fails
with `invalid_score`; `select count(*) from scores` is unchanged. The real maximum
`<max_score>` is accepted.

## Scenario 5 – Leaderboards

1. `/juegos/<slug>`: "Hoy", "Semana", "Histórico" filter correctly, highest first, top 3 in
   gold/cyan/pink, own rows marked "tú".
2. `/rankings` → "Por juego" → <Nombre>: podium, table, period filters. "Global" lists
   <Nombre>'s record.
3. Every other engine game and every demo game still behaves as before ("próximamente" for
   demos).
4. Consistency: `select slug from leaderboard_games` equals the games with `engine` in
   `lib/data.ts`.

## Scenario 6 – Phone (390 px, touch emulation)

1. `/juegos/<slug>/jugar`: the game area has the engine's aspect, fully visible above the touch
   pad, no page scroll.
2. The pad shows only the buttons this game uses; each does what the controls copy says; held
   buttons stop on release.
3. Canvas touch input (drag/tap) works if the game uses it. Credit line visible if any.

## Scenario 7 – Edge cases

1. Block the game's image assets → Spanish error with **Reintentar**; unblock → loads. Blocked
   sounds → plays silently.
2. **← Salir** mid-game → no sound, loop or listener survives (Performance panel idle).
3. Resize/rotate mid-game → field rescales, state kept. CPU throttling 6× → no tunnelling or
   skipped logic; ~60 fps without throttling.

## Scenario 8 – Portal rules

1. Instant navigation: `npm run build && npx next start`, click the game from the catalog and
   press **▶ JUGAR** → skeletons appear at once (development does not prefetch).
2. Detail page at 390 and 1440 px: title fully visible, no horizontal scroll.
3. Language: every state of the play screen (loading, error, start, notices, pause, game over,
   record, victory) has no English except "PRESS START", "GAME OVER", "INSERT COIN TO
   CONTINUE".
4. Backend off: without the `NEXT_PUBLIC_SUPABASE_*` vars, the build passes, the game plays,
   leaderboards show "no disponible" and saving reports an error.
5. If the engine contract was generalized: run the quickstart scenarios of every existing
   engine game (`specs/002-…` Ladrillazo 1–4, `specs/005-…` Bloques Bravos,
   `specs/006-…` La Culebrita, and any later integration) on desktop and on the touch pad;
   behaviour is unchanged, including held inputs (Ladrillazo ◀ ▶, Bloques Bravos ▼, La
   Culebrita A).

## Scenario 9 – Quality gates

```bash
npm run lint && npx tsc --noEmit && npm run format:check && npm run build
```

All pass; the build prerenders `/juegos/<slug>` and `/juegos/<slug>/jugar`.

## Release step (after PR review)

```bash
npm run db:push -- --dry-run   # only the new <slug>_leaderboard migration is pending
npm run db:push
```

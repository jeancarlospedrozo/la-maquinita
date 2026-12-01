# Quickstart: validating real leaderboards

Manual validation for [spec.md](./spec.md). There is no automated suite; check every scenario at
390 px and 1440 px. Contracts: [database functions](./contracts/database-functions.md),
[data seam](./contracts/leaderboard-seam.md). Model: [data-model.md](./data-model.md).

## Prerequisites

```bash
npm run db:start          # local Supabase (Docker)
npm run db:reset          # applies the leaderboard migration
npm run db:types          # database.types.ts must show no diff after commit
npm run db:status         # copy local URL + publishable key into .env.local
npm run dev
```

Gates before merge: `npm run lint`, `npx tsc --noEmit`, `npm run format:check`, `npm run build`.

## Scenario 1 — Save a score (Story 1)

1. Open `/juegos/ladrillazo/jugar`, play until "GAME OVER" with a score > 0 (empty board: any score
   qualifies).
2. "¡NUEVO RÉCORD!" asks for initials; "Guardar récord" is disabled while a slot shows "_".
3. Enter `ABC`, save. Expect a confirmation, then "GAME OVER".
4. Reload; the record area shows `ABC` and the score; "Tu récord" shows the same score.

## Scenario 2 — Save failure and retry (Story 1, FR-012)

1. Reach the initials screen, then stop the local stack (`npm run db:stop`) or go offline in
   DevTools.
2. Save: a Spanish error appears with "Reintentar" and "Salir sin guardar"; score and initials stay.
3. Restore the connection, press "Reintentar": saved once (check that only one row exists).

## Scenario 3 — Server-side validation (FR-005, SC-003)

From the browser console or the SQL editor of the local stack, call `submit_score` with: score
`1501`, `-10`, `15`, initials `ab`, `A_C`, a blocklisted word, game `cometa-loca`. Each must fail
with its code from the contract; `select count(*) from scores` is unchanged. Then save 6 valid scores
within a minute with the same player id: the 6th returns `rate_limited`.

## Scenario 4 — Detail page leaderboard (Story 2)

1. Seed rows across periods (SQL editor: insert with `created_at` set to now, 3 days ago and 20 days
   ago).
2. `/juegos/ladrillazo`: "Hoy", "Semana", "Histórico" show only the matching rows, highest first,
   ties ordered by save time, top 3 in gold/cyan/pink.
3. Rows saved from this browser are highlighted; if your best is outside the top 10, a `#NN` row
   appears at the end.
4. A period with no rows shows the empty state.
5. `/juegos/cometa-loca` (demo): leaderboard shows "próximamente"; no network request to the
   scores functions (DevTools → Network).

## Scenario 5 — Play screen record and qualification (Story 3, FR-004)

1. With ≥ 10 entries, finish a game below both your best and the 10th score: no initials screen.
2. Beat your own best (but not the top 10): initials screen appears.
3. Demo game play screen: record area shows "próximamente"/no record and never asks for initials.

## Scenario 6 — Rankings (Story 4)

1. "Por juego" with Ladrillazo: podium = top 3, table from position 4, "Cargar más" loads the next
   page, period filters work (incl. "Mes").
2. "Global": one row per game with entries in the period, newest record first, no podium.
3. "Amigos": Spanish notice about player accounts.
4. "Tu posición" bar: visible only when this browser has a score in the current view.

## Scenario 7 — Backend off (FR-012, SC-005)

1. Remove the two `NEXT_PUBLIC_SUPABASE_*` vars, `npm run build && npx next start`.
2. Build succeeds; every page loads; leaderboards show "no disponible"; no sample names
   (`kaiser_88`, `luzbel.exe`, …) appear on detail, play or Rankings screens.

## Scenario 8 — Storage blocked

Block site data in the browser: saving still works; "tú" highlight and "Tu récord" are empty; no
console errors.

## Scenario 9 — Consistency check

`select slug from leaderboard_games` matches the games with `engine` set in `lib/data.ts`.

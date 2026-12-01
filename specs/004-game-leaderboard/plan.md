# Implementation Plan: Real game leaderboards

**Branch**: `004-game-leaderboard` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-game-leaderboard/spec.md`

## Summary

Replace the sample leaderboards with real scores stored in Supabase. Players save a Ladrillazo
score with three initials from the "¡NUEVO RÉCORD!" screen; the detail page, the play screen's
record and the Rankings page read the saved scores. There are no accounts: an anonymous UUID in
`localStorage` identifies "tú". Writes and reads go through `SECURITY DEFINER` database functions
that validate input, rate-limit, rank and filter by period; the `scores` table itself is closed.
All reads happen in existing client components through a new data seam, `lib/leaderboard.ts`, so
pages stay prerendered. Demo-mode games show "próximamente".

## Technical Context

**Language/Version**: TypeScript 5, React 19.3, Next.js 16.4 (App Router, Cache Components);
SQL (Postgres 17, Supabase)

**Primary Dependencies**: existing `@supabase/supabase-js` + `@supabase/ssr` (browser client); no
new dependencies

**Storage**: Supabase Postgres — tables `leaderboard_games`, `scores`; browser `localStorage`
(`lm-player`, `lm-initials`)

**Testing**: no automated suite; manual [quickstart.md](./quickstart.md) at 390/1440 px plus the
lint/typecheck/format/build gates

**Target Platform**: modern browsers (desktop and mobile)

**Project Type**: web application (single Next.js project + Supabase migrations)

**Performance Goals**: leaderboard content in < 2 s on a typical connection (SC-004); page shell
never waits for it

**Constraints**: pages stay prerenderable; works without `.env.local` (unavailable states); only the
publishable key exists; no sample data shown as real

**Scale/Scope**: 1 game accepting scores today; top 10 per board, Rankings pages of 20; 4 screens
touched (detail, play, Rankings, record screen)

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle             | Check                                                                                                                                                                | Status                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| I. Spanish-first      | New copy (empty, próximamente, errors, Amigos notice, save states) in Spanish; error codes mapped to Spanish in the seam                                             | ✅                                     |
| II. Design fidelity   | Reuses existing leaderboard, podium and table markup; new states use tokens and `lm-*` classes; verified at 390/1440 px                                              | ✅                                     |
| III. Cache Components | No server reads; no `Date.now()` in render (dates come from the database); pages keep `generateStaticParams` and Suspense; `GameScreen` stops receiving record props | ✅                                     |
| IV. Server-first      | Client work stays in existing client islands; the detail page's "Tu récord" stat becomes a small client leaf, not the page                                           | ✅                                     |
| V. Data behind a seam | All score access through `lib/leaderboard.ts`; components never import `@supabase/*`; migration-versioned schema; RLS enabled on both tables                         | ✅ with note (see Complexity Tracking) |
| Tech constraints      | No new dependency; `localStorage` read only in effects/handlers, tolerant of failures                                                                                | ✅                                     |
| Workflow              | Feature branch, PR, all gates                                                                                                                                        | ✅                                     |

**Post-design re-check (after Phase 1)**: unchanged — all ✅, one justified note.

## Project Structure

### Documentation (this feature)

```text
specs/004-game-leaderboard/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── database-functions.md
│   └── leaderboard-seam.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
supabase/migrations/
└── <timestamp>_leaderboard.sql      # NEW: tables, indexes, RLS, functions, grants, seed

lib/
├── leaderboard.ts                   # NEW: data seam (contracts/leaderboard-seam.md)
├── player.ts                        # NEW: lm-player / lm-initials (anonymous id, last initials)
├── data.ts                          # remove sample leaderboards; acceptsScores(); TODOs (R7)
└── supabase/database.types.ts       # regenerated (npm run db:types)

components/
├── detail/DetailClient.tsx          # GameLeaderboard reads the seam; states; PersonalBest leaf
├── game/GameScreen.tsx              # fetch summary, qualifies(), save flow with error/retry
├── rankings/RankingsView.tsx        # Global / Por juego / Amigos, periods, Cargar más, Tu posición
└── ui.tsx                           # shared empty/unavailable row if reused by 2+ screens

app/juegos/[slug]/page.tsx           # drop sample leaderboard/personalBest props
app/juegos/[slug]/jugar/page.tsx     # drop globalRecord/globalHolder/personalBest props
```

**Structure Decision**: Single Next.js project. Database logic lives in one migration; the browser
reaches it only through `lib/leaderboard.ts`. No new route, no server action.

## Complexity Tracking

| Violation                                                                                  | Why Needed                                                                                                                                              | Simpler Alternative Rejected Because                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scores` has RLS enabled but **no policies**; access only via `SECURITY DEFINER` functions | Validation, blocklist and rate limit must run where the client cannot skip them, and `player_id` must never be readable by other visitors (research R2) | A direct insert/select policy cannot express the rate limit or blocklist and would expose `player_id` unless column privileges are revoked, which is fragile. "Deny everything direct" is the strictest reading of "anything not allowed is denied" |

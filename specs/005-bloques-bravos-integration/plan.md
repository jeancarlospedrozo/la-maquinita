# Implementation Plan: Bloques Bravos Integration (real falling-blocks game with leaderboard)

**Branch**: `005-bloques-bravos-integration` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-bloques-bravos-integration/spec.md`

## Summary

First, generalize the engine contract that 002 wrote for Ladrillazo, without changing
Ladrillazo: shared types in `lib/games/engine.ts`, named inputs (`press`/`hold`) instead of
`action()`/`setDirection()`, optional stats with `lines`, and per-engine registry fields (mobile
screen shape, HUD stats, sound, touch pad, in-game notices). Ladrillazo's notice moves to its own
component. Then port `references/tetris/` to a framework-free engine in
`lib/games/bloques-bravos/` (same rules, constants and scoring; score capped at 999 999; no text,
no theme toggle), drawn on a 450×600 canvas with the board and a next-piece column, mounted by
`BloquesBravosCanvas` and registered as `bloques-bravos`. The catalog entry "Bloques Bravos"
gains `engine` and its controls copy, and a new migration adds it to `leaderboard_games`
(999999, step 1), which switches on every leaderboard through the existing seam. Details:
[research.md](./research.md); contract: [contracts/engine.md](./contracts/engine.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict); Next.js 16.4.5, React 19.3 (React Compiler lint
rules)

**Primary Dependencies**: None new. Canvas 2D, `requestAnimationFrame`, Pointer Events,
Fullscreen API; `next/dynamic` (already used)

**Storage**: Supabase Postgres, one new row in `leaderboard_games` via migration; no new table.
No static assets (blocks are drawn).

**Testing**: No test suite (constitution). Manual scenarios in [quickstart.md](./quickstart.md)
plus quality gates

**Target Platform**: Modern desktop and mobile browsers (keyboard; touch pad on mobile)

**Project Type**: Web application (single Next.js App Router project)

**Performance Goals**: 60 fps canvas with no React render per frame; React updates only on stat
or phase changes

**Constraints**: Pages stay prerendered (engines created in effects only); no loop or listener
survives leaving the screen; Ladrillazo and demo games unchanged (spec User Story 5); detail
controls panel ≤ 3 rows; mobile 390×844 shows board and pad together

**Scale/Scope**: 1 new shared module, 3 engine modules, 2 new client components
(`BloquesBravosCanvas`, `LadrillazoNotice`), changes to `GameScreen`, `engines.ts`,
`LadrillazoCanvas` (none expected) and Ladrillazo's handle, `lib/data.ts`, 1 migration, docs

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                        | Assessment                                                                                                                                                                                                             | Status |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spanish-First Experience      | New copy all Spanish (controls, tip, description, "LÍNEAS"/"LN", ARIA "Juego Bloques Bravos", "A · caída instantánea"). Engine draws no text. Only "PRESS START" / "GAME OVER" / "INSERT COIN TO CONTINUE" in English. | PASS   |
| II. Design Fidelity              | Cabinet keeps the design's shapes: 4:3 desktop, 3:4 mobile (the design's own mobile shape). Canvas colours come from the `@theme` tokens; HUD boxes reuse `HudBox`, `font-pixel`, `lm-*`. Reduced motion unaffected.   | PASS   |
| III. Cache Components Compliance | No runtime data read; pages and `generateStaticParams` untouched; randomness (`Math.random`) and timing only inside the engine (effect/rAF). No new Next.js API (dynamic import reused, docs checked: R13).            | PASS   |
| IV. Server-First Components      | New client code is leaves inside the existing `GameScreen` island (`BloquesBravosCanvas`, `LadrillazoNotice`, registry). Play screen still without `SiteShell`.                                                        | PASS   |
| V. Data Behind a Seam            | Scores only through `lib/leaderboard.ts` (unchanged). Catalog stays in `lib/data.ts` with its `TODO`s. New migration only inserts a row in a table that already has RLS + explicit `select` policy; no secrets.        | PASS   |
| Tech constraints                 | No new dependency. Demo mode keeps every `GameScreen` state reachable for non-engine games.                                                                                                                            | PASS   |
| Workflow                         | Feature branch; quality gates in quickstart Scenario 9; manual checks at 390/1440 px; migration local first → PR → `db:push`.                                                                                          | PASS   |

**Post-design re-check (after Phase 1)**: PASS. The contract v2 adds fields only; nothing
weakens a principle. No complexity-tracking entries.

## Integration checklist coverage (add-game)

| Checklist item                        | Where in this plan                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 0. Contract generalization (first)    | `lib/games/engine.ts`, Ladrillazo handle, `engines.ts`, `GameScreen.tsx`, `LadrillazoNotice.tsx` — R1–R7      |
| 1. Engine `lib/games/bloques-bravos/` | `pieces.ts`, `engine.ts`, `index.ts` — R8, R9, R10                                                            |
| 2. Canvas wrapper                     | `components/game/BloquesBravosCanvas.tsx` (450×600, no `pixelated`) — R10                                     |
| 3. Registry `engines.ts`              | `bloques-bravos` entry with v2 fields — R3, contract                                                          |
| 4. Catalog `lib/data.ts`              | `engine` type from `EngineKey`, entry controls/description, sample record kept — R11                          |
| 5. Assets `public/games/<slug>/`      | Not applicable: no assets (drawn blocks), no credit                                                           |
| 6. Leaderboard migration              | `<ts>_bloques_bravos_leaderboard.sql` (999999, 1) → `db:reset` → `db:types` — R12, data-model                 |
| 7. Pages (003 rules)                  | No change expected; verify prerender and title fit (quickstart 8)                                             |
| 8. Play screen `GameScreen.tsx`       | Aspect map, stats HUD, sound visibility, pad from registry, `Notice` slot — R3–R7                             |
| 9. Docs                               | `CLAUDE.md` Architecture → contract v2 + second engine; this feature's `contracts/engine.md`; `quickstart.md` |

## Project Structure

### Documentation (this feature)

```text
specs/005-bloques-bravos-integration/
├── plan.md              # This file
├── research.md          # Phase 0: contract fit + decisions R1–R13
├── data-model.md        # Phase 1: leaderboard limits, catalog, engine state, scoring
├── quickstart.md        # Phase 1: manual scenarios + gates + release step
├── contracts/
│   └── engine.md        # Engine contract v2 (supersedes 002's)
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
lib/
├── games/
│   ├── engine.ts                    # NEW: shared contract types (EngineKey, EngineInput, …)
│   ├── ladrillazo/
│   │   ├── index.ts                 # re-export shared types; handle type from engine.ts
│   │   └── engine.ts                # press/hold instead of action/setDirection
│   └── bloques-bravos/              # NEW
│       ├── pieces.ts                # constants, pieces, colours, rotate/collide helpers
│       ├── engine.ts                # createBloquesBravosEngine: loop, input, draw
│       └── index.ts                 # public API
├── data.ts                          # Game.engine: EngineKey; bloques-bravos entry
components/game/
├── engines.ts                       # EngineDef v2; ladrillazo + bloques-bravos entries
├── GameScreen.tsx                   # generic aspect/stats/sound/pad/notice
├── LadrillazoNotice.tsx             # NEW: moved EngineNotice (unchanged texts)
├── LadrillazoCanvas.tsx             # unchanged (types path only, if needed)
└── BloquesBravosCanvas.tsx          # NEW
supabase/migrations/
└── <timestamp>_bloques_bravos_leaderboard.sql   # NEW: one insert
lib/supabase/database.types.ts       # regenerated (likely unchanged)
CLAUDE.md                            # Architecture: contract v2, second engine
```

**Structure Decision**: Single Next.js project, following the 002 layout: engines in
`lib/games/<slug>/`, client wrappers and registry in `components/game/`, migration in
`supabase/migrations/`.

## Implementation order

1. Shared types + Ladrillazo `press`/`hold` + registry v2 + `GameScreen` generalization +
   `LadrillazoNotice`. Verify Ladrillazo and a demo game unchanged (quickstart 8.5–8.6) before
   going on.
2. `lib/games/bloques-bravos/` engine and `BloquesBravosCanvas`; registry entry.
3. Catalog entry in `lib/data.ts`.
4. Migration → `npm run db:reset` → `npm run db:types`.
5. `CLAUDE.md`; quickstart run; quality gates.

Database order: migration file → `db:reset` → `db:types` (local, Docker) → PR review →
`db:push -- --dry-run` → `db:push`. Never against the remote project directly.

## Complexity Tracking

No violations to justify.

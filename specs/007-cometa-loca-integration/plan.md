# Implementation Plan: Cometa Loca Integration (original dodge-and-shoot game with leaderboard)

**Branch**: `007-cometa-loca-integration` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/007-cometa-loca-integration/spec.md`

## Summary

Write an original framework-free shooter engine in `lib/games/cometa-loca/` (800×600 field, ship
with 8-way movement, auto-fire, three asteroid sizes, scrap chain multiplier, scrap-charged
shield, 3 lives with recovery, six scheduled 30-s waves, 1-s final moment, reduced motion, no
text, no assets, silent), mounted by `CometaLocaCanvas` and registered as `cometa-loca`. The game
fits engine contract v2.1 (006) as it is, so `GameScreen` does not change. The existing demo
catalog entry "Cometa Loca" gains `engine`, its controls copy, a new description and a possible
sample record; the home "Top 5" and the "Leyenda" sample achievement are adjusted. A new
migration adds it to `leaderboard_games` (17550, step 10), which switches on every leaderboard
through the existing seam. Details: [research.md](./research.md); registry entry and inputs:
[contracts/engine-entry.md](./contracts/engine-entry.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict); Next.js 16, React 19 (React Compiler lint rules)

**Primary Dependencies**: None new. Canvas 2D, `requestAnimationFrame`, `matchMedia`;
`next/dynamic` (already used by the registry)

**Storage**: Supabase Postgres, one new row in `leaderboard_games` via migration; no new table.
No static assets (everything is drawn).

**Testing**: No test suite (constitution). Manual scenarios in [quickstart.md](./quickstart.md)
plus quality gates

**Target Platform**: Modern desktop and mobile browsers (keyboard; touch pad on mobile)

**Project Type**: Web application (single Next.js App Router project)

**Performance Goals**: 60 fps canvas with no React render per frame; React updates only on stat
or phase changes; fixed 120 Hz simulation substeps so fast shots never pass through an asteroid
(R3)

**Constraints**: Pages stay prerendered (engine created in an effect only); no loop or listener
survives leaving the screen; Ladrillazo, Bloques Bravos, La Culebrita and demo games unchanged;
`GameScreen.tsx` unchanged; detail controls panel ≤ 3 rows; 390×844 shows field and pad together;
reduced motion respected

**Scale/Scope**: 1 type addition, 3 engine modules, 1 client component, registry entry, catalog
entry + 2 sample-content edits, 1 migration, docs

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                        | Assessment                                                                                                                                                                                                                                       | Status |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| I. Spanish-First Experience      | Name "Cometa Loca" (existing). All new copy Spanish: controls, tip, description, ARIA "Juego Cometa Loca", "A · disparar"; the existing "B · escudo" fits. Engine draws no text. Only the closed list in English.                                | PASS   |
| II. Design Fidelity              | Cabinet keeps the design's 4:3 shape; HUD reuses the existing VIDAS/NIVEL boxes; canvas colours mirror the `@theme` tokens. Animated effects (recovery blink, final flash, starfield, rotation) respect `prefers-reduced-motion` (spec FR-012a). | PASS   |
| III. Cache Components Compliance | No runtime data read; pages and `generateStaticParams` untouched; `Math.random` and timing only inside the engine (effect/rAF).                                                                                                                  | PASS   |
| IV. Server-First Components      | New client code is a leaf inside the existing `GameScreen` island (`CometaLocaCanvas`, registry entry). Play screen still without `SiteShell`.                                                                                                   | PASS   |
| V. Data Behind a Seam            | Scores only through `lib/leaderboard.ts` (unchanged). Catalog and sample content in `lib/data.ts` with their `TODO`s. Migration only inserts a row in a table that already has RLS + explicit `select` policy; no secrets.                       | PASS   |
| Tech constraints                 | No new dependency. Demo mode unaffected.                                                                                                                                                                                                         | PASS   |
| Workflow                         | Feature branch; quality gates in quickstart Scenario 9; manual checks at 390/1440 px; migration local first → PR → `db:push`.                                                                                                                    | PASS   |

Originality (add-game rule): genre mechanics only; own comet-and-scrap theme, scrap chain
multiplier and scrap-charged shield, own drawn art; rocks fall straight down and never split, no
screen wrap, no rotating thrust ship (R1).

**Post-design re-check (after Phase 1)**: PASS. No contract change, no shared-component change.
No complexity-tracking entries.

## Integration checklist coverage (add-game)

| Checklist item                     | Where in this plan                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Contract fit                       | All 7 rows "yes" against the v2.1 code; no generalization — R0                                                            |
| 1. Engine `lib/games/cometa-loca/` | `rules.ts` (constants, pure rules, wave schedule), `engine.ts` (loop, input, collisions, draw), `index.ts` — R1–R11       |
| 2. Canvas wrapper                  | `components/game/CometaLocaCanvas.tsx` (800×600, no `pixelated`, "Juego Cometa Loca") — R1                                |
| 3. Registry `engines.ts`           | `cometa-loca` entry (4/3, `["lives","level"]`, silent, d-pad + A held, B tapped, "A · disparar") — contracts/engine-entry |
| 4. Catalog `lib/data.ts`           | Upgrade demo entry, controls, record "12.480", description; Top 5 reorder; "Leyenda" 15.000 — R12                         |
| 5. Assets `public/games/<slug>/`   | None (drawn)                                                                                                              |
| 6. Leaderboard migration           | `<ts>_cometa_loca_leaderboard.sql` (17550, 10) → `db:reset` → `db:types` — data-model                                     |
| 7. Pages (003 rules)               | No change; verify prerender and title fit (quickstart 8) — R13                                                            |
| 8. Play screen `GameScreen.tsx`    | No change: d-pad hold, A hold, B press with "B · escudo", lives+level HUD, 4:3 already supported (verified in code) — R0  |
| 9. Docs                            | `CLAUDE.md` → fourth engine (contract stays 006 v2.1); this feature's `contracts/engine-entry.md`; `quickstart.md`        |

## Project Structure

### Documentation (this feature)

```text
specs/007-cometa-loca-integration/
├── plan.md              # This file
├── research.md          # Phase 0: contract fit + decisions R0–R13
├── data-model.md        # Phase 1: leaderboard limits (17550 / 10), catalog, game model
├── quickstart.md        # Phase 1: manual scenarios + gates + release step
├── contracts/
│   └── engine-entry.md  # Cometa Loca's registry entry and inputs under contract v2.1 (no change)
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
lib/
├── games/
│   ├── engine.ts                    # EngineKey += "cometa-loca"
│   └── cometa-loca/                 # NEW
│       ├── rules.ts                 # field, sizes, speeds, waves, scoring, colours, schedule
│       ├── engine.ts                # createCometaLocaEngine: loop, input, collisions, draw
│       └── index.ts                 # public API
├── data.ts                          # cometa-loca entry upgraded; top5; achievements
components/game/
├── engines.ts                       # cometa-loca entry
└── CometaLocaCanvas.tsx             # NEW
supabase/migrations/
└── <timestamp>_cometa_loca_leaderboard.sql   # NEW: one insert
lib/supabase/database.types.ts       # regenerated (likely unchanged)
CLAUDE.md                            # Architecture: fourth engine
```

**Structure Decision**: Single Next.js project, same layout as 002/005/006: engine in
`lib/games/<slug>/`, client wrapper and registry in `components/game/`, migration in
`supabase/migrations/`.

## Implementation order

1. `EngineKey` += `"cometa-loca"`; `lib/games/cometa-loca/rules.ts` (pure rules and schedule).
2. `lib/games/cometa-loca/engine.ts` + `index.ts`; `CometaLocaCanvas`; registry entry.
3. Catalog entry, `top5` and `achievements` in `lib/data.ts`.
4. Migration → `npm run db:reset` → `npm run db:types`.
5. `CLAUDE.md`; quickstart run; quality gates.

Database order: migration file → `db:reset` → `db:types` (local, Docker) → PR review →
`db:push -- --dry-run` → `db:push`. Never against the remote project directly.

## Complexity Tracking

No violations to justify.

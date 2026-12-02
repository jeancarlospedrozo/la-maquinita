# Implementation Plan: La Culebrita Integration (original snake game with leaderboard)

**Branch**: `006-la-culebrita-integration` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-la-culebrita-integration/spec.md`

## Summary

First, a small contract step (v2.1): the touch pad's A button honours `touch.a`, so a game can
hold A (La Culebrita accelerates) while Ladrillazo and Bloques Bravos keep tapping it. Then write
an original framework-free snake engine in `lib/games/la-culebrita/` (20×15 grid on an 800×600
canvas, turn queue, fruit and golden fruit, levels 1–10, accelerate, 1-s final moment, reduced
motion, no text, no assets, silent), mounted by `LaCulebritaCanvas` and registered as
`la-culebrita`. A new catalog entry in "Clásicos" carries `engine` and its controls copy, and a
new migration adds it to `leaderboard_games` (26650, step 10), which switches on every
leaderboard through the existing seam. The user's `public/games/snake-assets/` (third-party art)
is deleted. Details: [research.md](./research.md); contract: [contracts/engine.md](./contracts/engine.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict); Next.js 16, React 19 (React Compiler lint rules)

**Primary Dependencies**: None new. Canvas 2D, `requestAnimationFrame`, Pointer Events,
`matchMedia`; `next/dynamic` (already used by the registry)

**Storage**: Supabase Postgres, one new row in `leaderboard_games` via migration; no new table.
No static assets (everything is drawn).

**Testing**: No test suite (constitution). Manual scenarios in [quickstart.md](./quickstart.md)
plus quality gates

**Target Platform**: Modern desktop and mobile browsers (keyboard; touch pad on mobile)

**Project Type**: Web application (single Next.js App Router project)

**Performance Goals**: 60 fps canvas with no React render per frame; React updates only on stat
or phase changes; steps down to 35 ms never skip a collision check

**Constraints**: Pages stay prerendered (engine created in an effect only); no loop or listener
survives leaving the screen; Ladrillazo, Bloques Bravos and demo games unchanged; detail
controls panel ≤ 3 rows; 390×844 shows grid and pad together; reduced motion respected

**Scale/Scope**: 1 small `GameScreen` change (A button), 1 type addition, 3 engine modules,
1 client component, registry entry, catalog entry, 1 migration, docs, asset folder removal

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                        | Assessment                                                                                                                                                                                                                        | Status |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spanish-First Experience      | Name "La Culebrita" (the user's "Snake" was replaced to meet this principle). All new copy Spanish: controls, tip, description, ARIA "Juego La Culebrita", "A · acelerar". Engine draws no text. Only the closed list in English. | PASS   |
| II. Design Fidelity              | Cabinet keeps the design's shapes (4:3); colours from the `@theme` tokens; HUD reuses existing boxes. Animated effects (blink, flash) respect `prefers-reduced-motion` (spec FR-006a).                                            | PASS   |
| III. Cache Components Compliance | No runtime data read; pages and `generateStaticParams` untouched; `Math.random` and timing only inside the engine (effect/rAF).                                                                                                   | PASS   |
| IV. Server-First Components      | New client code is a leaf inside the existing `GameScreen` island (`LaCulebritaCanvas`, registry entry). Play screen still without `SiteShell`.                                                                                   | PASS   |
| V. Data Behind a Seam            | Scores only through `lib/leaderboard.ts` (unchanged). Catalog in `lib/data.ts` with its `TODO`s. Migration only inserts a row in a table that already has RLS + explicit `select` policy; no secrets.                             | PASS   |
| Tech constraints                 | No new dependency. Demo mode unaffected.                                                                                                                                                                                          | PASS   |
| Workflow                         | Feature branch; quality gates in quickstart Scenario 9; manual checks at 390/1440 px; migration local first → PR → `db:push`.                                                                                                     | PASS   |

Originality (add-game rule): genre mechanics only; own name, own drawn art, own golden-fruit
twist; the supplied third-party sprites are not used and are removed.

**Post-design re-check (after Phase 1)**: PASS. Contract v2.1 only adds an option to the A
button and documents end animations inside `playing`; no principle weakened. No
complexity-tracking entries.

## Integration checklist coverage (add-game)

| Checklist item                      | Where in this plan                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 0. Contract generalization (first)  | A button follows `touch.a` in `GameScreen.tsx` `TouchControls`; `EngineKey` += `la-culebrita` — R0   |
| 1. Engine `lib/games/la-culebrita/` | `rules.ts` (constants, step time, scoring), `engine.ts` (loop, input, draw), `index.ts` — R1–R9, R11 |
| 2. Canvas wrapper                   | `components/game/LaCulebritaCanvas.tsx` (800×600, pixelated, "Juego La Culebrita") — R1              |
| 3. Registry `engines.ts`            | `la-culebrita` entry (4/3, `["level"]`, silent, pad with A hold, "A · acelerar") — R10, contract     |
| 4. Catalog `lib/data.ts`            | New entry, controls, sample record "4.820" — R12                                                     |
| 5. Assets `public/games/<slug>/`    | None (drawn). Delete `public/games/snake-assets/` (third-party art) — R11                            |
| 6. Leaderboard migration            | `<ts>_la_culebrita_leaderboard.sql` (26650, 10) → `db:reset` → `db:types` — data-model               |
| 7. Pages (003 rules)                | No change; verify prerender and title fit (quickstart 8) — R13                                       |
| 8. Play screen `GameScreen.tsx`     | Only the A button (R0); end screens, record qualification, saving unchanged                          |
| 9. Docs                             | `CLAUDE.md` → contract v2.1 + third engine; this feature's `contracts/engine.md`; `quickstart.md`    |

## Project Structure

### Documentation (this feature)

```text
specs/006-la-culebrita-integration/
├── plan.md              # This file
├── research.md          # Phase 0: contract fit + decisions R0–R13
├── data-model.md        # Phase 1: leaderboard limits (26650 / 10), catalog, engine state
├── quickstart.md        # Phase 1: manual scenarios + gates + release step
├── contracts/
│   └── engine.md        # Engine contract v2.1 (supersedes 005's v2)
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
lib/
├── games/
│   ├── engine.ts                    # EngineKey += "la-culebrita"
│   └── la-culebrita/                # NEW
│       ├── rules.ts                 # grid, step time, scoring, colours, fruit bitmaps
│       ├── engine.ts                # createLaCulebritaEngine: loop, input, draw
│       └── index.ts                 # public API
├── data.ts                          # new la-culebrita entry
components/game/
├── engines.ts                       # la-culebrita entry
├── GameScreen.tsx                   # TouchControls: A follows touch.a
└── LaCulebritaCanvas.tsx            # NEW
supabase/migrations/
└── <timestamp>_la_culebrita_leaderboard.sql   # NEW: one insert
lib/supabase/database.types.ts       # regenerated (likely unchanged)
public/games/snake-assets/           # DELETED (untracked third-party sprites)
CLAUDE.md                            # Architecture: contract v2.1, third engine
```

**Structure Decision**: Single Next.js project, same layout as 002/005: engine in
`lib/games/<slug>/`, client wrapper and registry in `components/game/`, migration in
`supabase/migrations/`.

## Implementation order

1. Contract v2.1: `EngineKey` and the A button in `TouchControls`. Check Ladrillazo and Bloques
   Bravos A behaviour unchanged (quickstart 8.5).
2. `lib/games/la-culebrita/` engine and `LaCulebritaCanvas`; registry entry.
3. Catalog entry in `lib/data.ts`; delete `public/games/snake-assets/`.
4. Migration → `npm run db:reset` → `npm run db:types`.
5. `CLAUDE.md`; quickstart run; quality gates.

Database order: migration file → `db:reset` → `db:types` (local, Docker) → PR review →
`db:push -- --dry-run` → `db:push`. Never against the remote project directly.

## Complexity Tracking

No violations to justify.

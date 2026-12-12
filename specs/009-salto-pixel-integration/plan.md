# Implementation Plan: Salto Pixel Integration (original vertical platformer with leaderboard)

**Branch**: `009-salto-pixel-integration` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/009-salto-pixel-integration/spec.md`

## Summary

Write an original framework-free platformer engine in `lib/games/salto-pixel/` (450×600 field,
auto-bouncing pixel steered left/right with edge wrap, one extra jump per flight, four platform
kinds, five generated stages of 40 platforms and 10 coins, rising camera with auto-rise in stages
4–5, 3 lives with a centred rescue platform, 1-s final moment, three skins, reduced motion, no
text, no assets, silent), mounted by `SaltoPixelCanvas` and registered as `salto-pixel`. The game
fits engine contract v2.2 as it is, so `GameScreen` does not change. The existing demo catalog
entry "Salto Pixel" gains `engine`, its controls copy, a new description, duration "< 3 min" and
a possible sample record. A new migration adds it to `leaderboard_games` (11250, step 10), which
switches on every leaderboard through the existing seam. Details: [research.md](./research.md);
registry entry and inputs: [contracts/engine-entry.md](./contracts/engine-entry.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict); Next.js 16, React 19 (React Compiler lint rules)

**Primary Dependencies**: None new. Canvas 2D, `requestAnimationFrame`, `matchMedia`;
`next/dynamic` (already used by the registry)

**Storage**: Supabase Postgres, one new row in `leaderboard_games` via migration; no new table.
No static assets (everything is drawn). Skin choice uses the existing `lm-skins` localStorage key.

**Testing**: No test suite (constitution). Manual scenarios in [quickstart.md](./quickstart.md)
plus quality gates

**Target Platform**: Modern desktop and mobile browsers (keyboard; touch pad on mobile)

**Project Type**: Web application (single Next.js App Router project)

**Performance Goals**: 60 fps canvas with no React render per frame; React updates only on stat
or phase changes; fixed 120 Hz simulation substeps so the pixel never passes through a platform
(R4)

**Constraints**: Pages stay prerendered (engine created in an effect only); no loop or listener
survives leaving the screen; the other four engines and demo games unchanged; `GameScreen.tsx`
unchanged; detail controls panel ≤ 3 rows; 390×844 shows field and pad together; reduced motion
respected; no colour literal outside `skins.ts`

**Scale/Scope**: 1 type addition, 4 engine modules, 1 client component, registry entry, catalog
entry, 1 migration, docs

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                        | Assessment                                                                                                                                                                                                                   | Status |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spanish-First Experience      | Name "Salto Pixel" (existing). All new copy Spanish: controls, tip, touch sentence, description, ARIA "Juego Salto Pixel", "A · salto extra". Engine draws no text. Only the closed list in English.                         | PASS   |
| II. Design Fidelity              | Cabinet keeps the design's shapes (3:4 mobile, 4:3 desktop slot as Bloques Bravos); HUD reuses VIDAS/NIVEL; Clásico colours mirror the `@theme` tokens. Blink, squash, coin spin and final animation respect reduced motion. | PASS   |
| III. Cache Components Compliance | No runtime data read; pages and `generateStaticParams` untouched; `Math.random` and timing only inside the engine (effect/rAF).                                                                                              | PASS   |
| IV. Server-First Components      | New client code is a leaf inside the existing `GameScreen` island (`SaltoPixelCanvas`, registry entry). Play screen still without `SiteShell`.                                                                               | PASS   |
| V. Data Behind a Seam            | Scores only through `lib/leaderboard.ts` (unchanged). Catalog content in `lib/data.ts` with its `TODO`. Migration only inserts a row in a table that already has RLS + explicit `select` policy; no secrets.                 | PASS   |
| Tech constraints                 | No new dependency. Demo mode unaffected.                                                                                                                                                                                     | PASS   |
| Workflow                         | Feature branch; quality gates in quickstart Scenario 10; manual checks at 390/1440 px; migration local first → PR → `db:push`.                                                                                               | PASS   |

Originality (add-game rule): genre mechanics only; own lost-pixel theme, goal monitor, extra jump,
five fixed-count stages and look; no squared-paper background, no doodled creature, no enemies
(R1).

**Post-design re-check (after Phase 1)**: PASS. No contract change, no shared-component change.
No complexity-tracking entries.

## Integration checklist coverage (add-game)

| Checklist item                     | Where in this plan                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Contract fit                       | All 8 rows "yes"/n/a against the v2.2 code; no generalization — R0                                                                   |
| 1. Engine `lib/games/salto-pixel/` | `rules.ts` (constants, stage builder, bonuses), `skins.ts`, `engine.ts` (loop, input, collisions, camera, draw), `index.ts` — R1–R12 |
| 2. Canvas wrapper                  | `components/game/SaltoPixelCanvas.tsx` (450×600, no `pixelated`, "Juego Salto Pixel", `skin` prop → `setSkin`) — R1                  |
| 3. Registry `engines.ts`           | `salto-pixel` entry (3/4, `["lives","level"]`, silent, ◀ ▶ held, A tapped, "A · salto extra") — contracts/engine-entry               |
| 4. Catalog `lib/data.ts`           | Upgrade demo entry: engine, controls, record "8.640", duration "< 3 min", description — R13, data-model §2                           |
| 5. Assets `public/games/<slug>/`   | None (drawn)                                                                                                                         |
| 6. Leaderboard migration           | `<ts>_salto_pixel_leaderboard.sql` (11250, 10) → `db:reset` → `db:types` — data-model §1                                             |
| 7. Pages (003 rules)               | No change; verify prerender and title fit (quickstart 9) — R13                                                                       |
| 8. Play screen `GameScreen.tsx`    | No change: ◀ ▶ hold, A press, lives+level HUD, 3:4 slot and SkinPicker already supported (verified in code) — R0                     |
| 9. Docs                            | `CLAUDE.md` → fifth engine; this feature's `contracts/engine-entry.md`; `quickstart.md`; stale rows of `engine-contract-fit.md`      |

## Project Structure

### Documentation (this feature)

```text
specs/009-salto-pixel-integration/
├── plan.md              # This file
├── research.md          # Phase 0: contract fit + decisions R0–R13
├── data-model.md        # Phase 1: leaderboard limits (11250 / 10), catalog, game model, palettes
├── quickstart.md        # Phase 1: manual scenarios + gates + release step
├── contracts/
│   └── engine-entry.md  # Salto Pixel's registry entry and inputs under contract v2.2 (no change)
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
lib/
├── games/
│   ├── engine.ts                    # EngineKey += "salto-pixel"
│   └── salto-pixel/                 # NEW
│       ├── rules.ts                 # field, physics, sizes, per-stage table, buildStage, bonuses
│       ├── skins.ts                 # Palette + SKINS (clasico, neon, retro)
│       ├── engine.ts                # createSaltoPixelEngine: loop, input, collisions, camera, draw
│       └── index.ts                 # public API
├── data.ts                          # salto-pixel entry upgraded
components/game/
├── engines.ts                       # salto-pixel entry
└── SaltoPixelCanvas.tsx             # NEW
supabase/migrations/
└── <timestamp>_salto_pixel_leaderboard.sql   # NEW: one insert
lib/supabase/database.types.ts       # regenerated (likely unchanged)
CLAUDE.md                            # Architecture: fifth engine
.claude/skills/add-game/references/engine-contract-fit.md   # stale rows (B used, 4 engines)
```

**Structure Decision**: Single Next.js project, same layout as 005–007: engine in
`lib/games/<slug>/`, client wrapper and registry in `components/game/`, migration in
`supabase/migrations/`.

## Implementation order

1. `EngineKey` += `"salto-pixel"`; `lib/games/salto-pixel/rules.ts` (constants, stage builder) and
   `skins.ts`.
2. `lib/games/salto-pixel/engine.ts` + `index.ts`; `SaltoPixelCanvas`; registry entry.
3. Catalog entry in `lib/data.ts`.
4. Migration → `npm run db:reset` → `npm run db:types`.
5. Docs (`CLAUDE.md`, add-game reference rows); `skin-designer` audit; quickstart run; quality
   gates.

Database order: migration file → `db:reset` → `db:types` (local, Docker) → PR review →
`db:push -- --dry-run` → `db:push`. Never against the remote project directly.

## Complexity Tracking

No violations to justify.

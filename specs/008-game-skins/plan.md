# Implementation Plan: Game Skins (clásico, neon y retro for every real game)

**Branch**: `feat/skin-designer` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/008-game-skins/spec.md`

## Summary

Give the four real engines three palettes each (`clasico` = today, `neon`, `retro`) in a new
`lib/games/<slug>/skins.ts`, typed `Record<SkinKey, Palette>`, and move every colour constant and
literal out of the drawing code into them. Engine contract v2.1 grows to v2.2 with one creation
option (`options.skin`) and one handle method (`setSkin`), which swaps the palette without
reloading (every engine already redraws each frame). The play screen gets a `SkinPicker` radio
group ("Aspecto": Clásico / Neón / Retro) on the start and end overlays of engine games, backed by
a per-game `localStorage` store (`lib/skin.ts`, `lm-skins`) read through `useSyncExternalStore`.
Ladrillazo derives recoloured copies of its sprite sheet once per skin and paints its own
background. No database, scoring or leaderboard change. Details: [research.md](./research.md),
contract: [contracts/skins.md](./contracts/skins.md), values: [palettes.md](./palettes.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict); Next.js 16, React 19 (React Compiler lint rules)

**Primary Dependencies**: None new. Canvas 2D (`shadowBlur`, `getImageData`), `localStorage`,
`useSyncExternalStore`

**Storage**: Browser `localStorage` key `lm-skins` (JSON slug → skin). No Supabase change.

**Testing**: No test suite (constitution). Manual scenarios in [quickstart.md](./quickstart.md)
plus quality gates; Clásico before/after screenshots

**Target Platform**: Modern desktop and mobile browsers

**Project Type**: Web application (single Next.js App Router project)

**Performance Goals**: 60 fps unchanged in every skin; glow limited to a few draws per frame (R8);
Ladrillazo sheet derivation once per skin, a few ms (R9)

**Constraints**: Clásico pixel-identical; pages stay prerendered (skin read on the client only,
server snapshot `clasico`); engines created once (no remount on skin change); no new assets; no
nested interactive elements in overlays; reduced motion unchanged; demo games unchanged

**Scale/Scope**: 1 type file change, 1 new store, 1 new component, 4 new `skins.ts`, 4 engines and
4 canvas wrappers refactored to palettes, `GameScreen` overlay changes, docs (CLAUDE.md, add-game
skill, contract)

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                        | Assessment                                                                                                                                                                                                                                                                               | Status |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spanish-First Experience      | New copy all Spanish: "Aspecto", "Clásico", "Neón", "Retro". Keys `clasico`/`neon`/`retro` are code identifiers. No new English UI text.                                                                                                                                                 | PASS   |
| II. Design Fidelity              | Clásico reproduces today's canvas exactly. Picker reuses `SegmentedTabs` classes and existing tokens (`bg-line`, `text-cyan`, `text-muted`); no re-inlined glow. Neón values derive from the tokens. Reduced-motion branches kept in every skin. Overlays look the same plus the picker. | PASS   |
| III. Cache Components Compliance | Skin read only via `useSyncExternalStore` with a `clasico` server snapshot; no runtime data during render, no route changes.                                                                                                                                                             | PASS   |
| IV. Server-First Components      | New client code is inside the existing `GameScreen` island (`SkinPicker`, `lib/skin.ts` hook). Play screen still without `SiteShell`.                                                                                                                                                    | PASS   |
| V. Data Behind a Seam            | Skin preference is local UI state like favorites (`useFavorites` precedent); nothing reaches the backend; scores untouched.                                                                                                                                                              | PASS   |
| Tech constraints                 | No new dependency, no new asset; Petraheim credit kept, derivatives allowed (user).                                                                                                                                                                                                      | PASS   |
| Workflow                         | Spec Kit feature dir; quality gates in quickstart S10; manual checks at 390/1440 px.                                                                                                                                                                                                     | PASS   |

**Post-design re-check (after Phase 1)**: PASS. Contract change is additive (v2.2) and documented;
spec FR-010 and FR-016 amended to match R1/R2. No complexity-tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/008-game-skins/
├── plan.md              # This file
├── spec.md
├── palettes.md          # Proposed values per game × skin (skin-designer audit)
├── research.md          # Phase 0: R0–R11
├── data-model.md        # Phase 1: SkinKey, choice store, palette roles
├── quickstart.md        # Phase 1: manual scenarios S1–S10
├── contracts/
│   └── skins.md         # Engine contract v2.2 (= 006 v2.1 + skins)
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
lib/
├── skin.ts                          # NEW: SKINS, DEFAULT_SKIN, SKIN_LABELS, isSkinKey, useSkin(slug)
└── games/
    ├── engine.ts                    # SkinKey, EngineOptions, EngineHandle.setSkin; header → v2.2
    ├── bloques-bravos/
    │   ├── skins.ts                 # NEW: Palette + SKINS (marks, ghost style)
    │   ├── pieces.ts                # COLORS removed (shapes stay)
    │   └── engine.ts                # draw from pal; marks; outline ghost; glow on active/next
    ├── la-culebrita/
    │   ├── skins.ts                 # NEW
    │   ├── rules.ts                 # colour constants removed
    │   └── engine.ts                # draw from pal; golden frame; halo alpha; body as one path
    ├── cometa-loca/
    │   ├── skins.ts                 # NEW
    │   ├── rules.ts                 # colour constants removed
    │   └── engine.ts                # draw from pal; asteroid colour index; flame glow
    └── ladrillazo/
        ├── skins.ts                 # NEW
        ├── sprites.ts               # deriveSheet(original, treatment) with fallback
        └── engine.ts                # fillRect(pal.bg); per-skin sheet cache; glow per sprite
components/game/
├── engines.ts                       # EngineCanvasProps.skin; header → v2.2
├── SkinPicker.tsx                   # NEW: radiogroup "Aspecto"
├── GameScreen.tsx                   # useSkin; picker on start/over; start overlay as div + button layer; key guard
├── LadrillazoCanvas.tsx             # skin prop → options + setSkin effect
├── BloquesBravosCanvas.tsx          # same
├── LaCulebritaCanvas.tsx            # same
└── CometaLocaCanvas.tsx             # same
CLAUDE.md                            # skins paragraph; contract v2.2
.claude/skills/add-game/references/  # integration-checklist.md + engine-contract-fit.md: skins item/row
```

**Structure Decision**: Single Next.js project. Palettes live next to each engine (same layout as
`rules.ts`/`pieces.ts`), the store next to `lib/useFavorites.ts`, the picker with the other play
screen pieces in `components/game/`.

## Implementation order

1. Contract types in `lib/games/engine.ts`; `lib/skin.ts`; `SkinPicker`.
2. Per engine, one at a time (La Culebrita → Cometa Loca → Bloques Bravos → Ladrillazo):
   `skins.ts` with `clasico` only filled from current constants → refactor drawing to `pal` →
   verify Clásico screenshots match → add `neon` and `retro` and the drawing hints → `setSkin` +
   `options.skin` → wrapper prop and effect.
3. `GameScreen`: `useSkin(slug)`, pass `skin` to `Canvas`, picker on `start` and `over`, start
   overlay restructure, keyboard guard.
4. Docs: `CLAUDE.md`, add-game references, engine.ts/engines.ts headers.
5. Quickstart S1–S10.

## Complexity Tracking

No violations to justify.

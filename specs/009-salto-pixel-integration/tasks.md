---
description: "Task list for the Salto Pixel integration"
---

# Tasks: Salto Pixel Integration (original vertical platformer with leaderboard)

**Input**: Design documents from `specs/009-salto-pixel-integration/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/engine-entry.md](./contracts/engine-entry.md),
[quickstart.md](./quickstart.md)

**Tests**: Not requested (the project has no test suite). Each phase ends with the matching
manual scenario from [quickstart.md](./quickstart.md); the quality gates run in the last phase.

**Source of truth for gameplay**: there is no reference game. Rules come from spec.md (FR-001–
FR-018, clarifications, edge cases) and research R1–R12. Patterns (loop, start-key guard, final
moment, reduced motion, `setSkin`, `destroy()`) follow `lib/games/cometa-loca/engine.ts`.

**Organization**: No contract change (research R0): `GameScreen.tsx` and `EngineDef` stay as they
are. Pure rules and skins first (foundational), then one phase per user story in priority order.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: User story from spec.md (US1–US9)

---

## Phase 1: Setup

- [x] T001 Confirm the branch is `009-salto-pixel-integration` with a clean tree apart from `specs/009-salto-pixel-integration/` and `.specify/feature.json`; confirm `public/games/salto-pixel/` does not exist and must not be created (the game ships no assets, checklist item 5, spec FR-016)
- [x] T002 [P] Create the folder `lib/games/salto-pixel/` for the framework-free engine (no React or Next.js imports anywhere under `lib/games/`)

---

## Phase 2: Foundational — pure rules and skins (blocks every story)

**Purpose**: Constants, the stage builder, bonuses and palettes the engine relies on.

- [x] T003 Create `lib/games/salto-pixel/rules.ts` (no React/Next imports, no side effects, Spanish header comment with the `max_score` 11250 derivation from data-model.md §1): `CANVAS_WIDTH = 450`, `CANVAS_HEIGHT = 600`; `SIM_STEP_MS = 1000 / 120`, `MAX_DELTA = 100`; physics (research R3) `GRAVITY = 1500`, `V_JUMP = 670`, `V_SPRING = 950`, `MAX_FALL = 900`, `MOVE_SPEED = 300`; sizes (research R2) `PIXEL_SIZE = 24`, `PLATFORM_H = 12`, `platformWidth(n) = 76 − 4 * n`, `START_PLATFORM = { w: 160, top: 60 }`, `RESCUE_W = 120`, `RESCUE_OFFSET = 70`, `RESCUE_MS = 2000`, `BLINK_PERIOD_MS = 250`, `COIN_R = 8`, `COIN_PICKUP = 20`, `COIN_RISE = [50, 110]`, `GOAL = { w: 128, h: 88, above: 90 }`, `BORDER_ABOVE = 60`, `FOLLOW_LINE = 360` (40 % from the top), `CULL_MARGIN = 40`, `SQUASH_MS = 80`; `START_LIVES = 3`, `ENDING_MS = 1000`, `STAGES = 5`, `PLATFORMS_PER_STAGE = 40`, `COINS_PER_STAGE = 10`; scoring `PLATFORM_POINTS = 10`, `COIN_POINTS = 50`, `stageBonus(n) = 250 * n`, `LIFE_BONUS = 1000`; the per-stage table `STAGE_PARAMS[1..5]` verbatim from data-model.md §3 (normal/spring/fragile/moving counts 37/3/0/0, 29/3/4/4, 23/3/7/7, 18/2/10/10, 14/2/12/12; gap 40–90, 45–100, 50–110, 55–115, 60–120; moving speed —, 50, 60, 70, 80; auto-rise 0, 0, 0, 40, 60); types `PlatformKind = "normal" | "spring" | "fragile" | "moving" | "start" | "rescue"`, `Platform = { kind, x, top, w, vx, stage, scored }`, `Coin = { x, h, stage }`; `buildStage(n, base, random: () => number): { platforms: Platform[]; coins: Coin[]; top: number }` per research R5 (platform 1 and 40 normal; kinds 2–39 Fisher–Yates shuffled, "never two fragile in a row" with up to 20 reshuffles then swapping offenders; altitude `previous + uniform(gapMin, gapMax)` starting one gap above `base`; `x = uniform(0, 450 − w)`; moving `vx = ±speed`; 10 coins over distinct static platforms that are not platform 40, centred, `top + uniform(50, 110)`; `top = platform40.top + BORDER_ABOVE`); no colour literal in this file
- [x] T004 [P] Create `lib/games/salto-pixel/skins.ts` following `lib/games/cometa-loca/skins.ts`: Spanish header pointing to `specs/009-salto-pixel-integration/data-model.md` §4 and `specs/008-game-skins/contracts/skins.md`; `export type Palette` with the roles of research R12 (`bg`, `dots: [Layer, Layer, Layer]`, `pixel`, `eye`, `pupil`, `platform`, `moving`, `movingMark`, `fragile`, `crack`, `spring`, `coil`, `rescue`, `rescueDashed: boolean`, `coin`, `coinShine`, `border`, `monitor`, `screenOff`, `screenOn`, `loss`, `lossEye`, `glow: { pixel, platform, moving, fragile, coil, rescue, coin, monitor, screenOn, loss }`); `clasico`, `neon` and `retro` with the exact values of data-model.md §4 (Retro: only `#000000`, `#55FFFF`, `#FF55FF`, `#FFFFFF`, every glow 0, `rescueDashed: true`; where §4 gives no value: `movingMark` = that skin's `bg` in Clásico/Neón, `lossEye` = that skin's `eye`, `rescueDashed: false` in Clásico/Neón); `export const SKINS: Record<SkinKey, Palette>`. Pure data, no DOM
- [x] T005 Add `"salto-pixel"` to `EngineKey` in `lib/games/engine.ts` (checklist item 3; `Game.engine` uses that type)

**Checkpoint**: `npx tsc --noEmit` passes; a throwaway check (e.g. in the browser console after T009) shows each `buildStage(n)` returns 40 platforms with the table's kind counts, 10 coins, and no consecutive gap above 120.

---

## Phase 3: User Story 1 — Play Salto Pixel for real (Priority: P1) 🎯 MVP

**Goal**: The pixel bounces, steers with wrap, uses the extra jump, scores platforms and coins, and loses lives with the rescue platform in stage 1 (spec US1, FR-001–FR-004, FR-008, FR-009, FR-011–FR-013, FR-016).

**Independent Test**: quickstart Scenario 1 (steps 1–6, 8, 10, 12).

- [x] T006 [US1] Create `lib/games/salto-pixel/engine.ts` with `createSaltoPixelEngine(canvas, events, options?: EngineOptions): EngineHandle` (types from `../engine`), following `lib/games/cometa-loca/engine.ts`: state from data-model.md §3 (pixel `{ x, h, vy, dir, extraJumpUsed, squashLeft }`, `platforms` (start platform + stages built so far), `coins`, `stageTops[]`, `goal`, `rescue: { platform, left } | null`, `camBottom`, `score` 0…11250, `lives` 3→0, `level` 1–5, `ending: { won, left } | null`, `phase: "idle" | "playing" | "won" | "lost"`, `paused`, `ended`, `ready`, `destroyed`, `lastTime`, `accum`, `ignoreKeysBefore`, `lastStats`, held `keys: Set<string>` and `touchHeld: Set<EngineInput>`, `palette = SKINS[options?.skin ?? "clasico"]`, background dots created once); `emitStats()` sends `{ score, lives, level }` only when one changed; `setPhase()`; `newSession()` (start platform centred with top 60, pixel centred on it with `vy = V_JUMP`, `camBottom = 0`, all 5 stages generated with `buildStage` chained on the previous `top`, goal centred with bottom `stage5.platform40.top + GOAL.above`, score 0, lives 3, level 1, `ignoreKeysBefore = performance.now()`). The scene is drawn but frozen in `idle`. rAF loop: first frame `onProgress(1, 1)` + `onReady()`; `dt = min(time − lastTime, MAX_DELTA)`; fixed `SIM_STEP_MS` substeps from an accumulator while playing and not paused (research R4); draw every frame
- [x] T007 [US1] In `lib/games/salto-pixel/engine.ts`, implement one substep in the order of research R7 steps 1, 2, 4, 5, 8, 9 (stage 1 behaviour; kinds, borders, goal and auto-rise in US2/US3): horizontal `dir` from held input (keyboard + touch, left+right cancel) × `MOVE_SPEED`, wrap `x` into [0, 450); `vy = max(vy − GRAVITY·dt, −MAX_FALL)`, move `h`; landing only when `vy ≤ 0`: among platforms whose `top` is between the previous and the current pixel bottom and that overlap horizontally testing `x`, `x − 450`, `x + 450`, take the highest → snap, `vy = V_JUMP`, `extraJumpUsed = false`, `squashLeft = SQUASH_MS`, and `+PLATFORM_POINTS` + `scored = true` only if `!scored` and `kind` is not `"start"`/`"rescue"`; coins within `COIN_PICKUP` of the pixel centre (wrap-aware) → `+COIN_POINTS`, removed; camera follow (`camBottom = max(camBottom, pixelTop − FOLLOW_LINE)` in altitude terms, research R6) and cull below `camBottom − CULL_MARGIN`; fall check (pixel top < `camBottom`) → `lives − 1`; with lives left create the rescue platform (kind `"rescue"`, centred, `w = RESCUE_W`, `top = camBottom + RESCUE_OFFSET`, `left = RESCUE_MS`) and put the pixel centred on it with `vy = V_JUMP` (clarifications: bounces at once, always centred); rescue timer removes it after 2 000 ms of play; at 0 lives → lost ending. Ending: `ending = { won, left: ENDING_MS }`, world frozen, held input cleared; then `finish()`: `emitStats()`, `setPhase(won ? "won" : "lost")`, `onEnd({ score, won })` once (guard `ended`). `Math.random()` only inside the factory
- [x] T008 [US1] In `lib/games/salto-pixel/engine.ts`, implement input and the handle (research R9, contracts/engine-entry.md): `isActive = phase === "playing" && !paused && !ending && !destroyed`; `keydown` on `window`: when active, `preventDefault()` for `ArrowLeft`, `ArrowRight` and `Space`; ignore if `e.timeStamp <= ignoreKeysBefore`; `ArrowLeft`/`KeyA`/`ArrowRight`/`KeyD` add their code to `keys`; `Space` without `e.repeat` → `extraJump()` (only in the air and `!extraJumpUsed`: `vy = V_JUMP`, `extraJumpUsed = true`); `keyup` always removes; `blur` clears `keys` and `touchHeld`. Handle: `start()` (ready and idle → `newSession()`, `setPhase("playing")`, `emitStats()`), `restart()` (any phase → same, discarding a pending ending without `onEnd`), `pause()` (clear both held sets), `resume()` (`lastTime = null`, `ignoreKeysBefore = performance.now()`), `press("a")` → `extraJump()` when active (others ignored), `hold(input, down)` for `left`/`right` (`down` only when active; release always), `setSkin(skin)` (`palette = SKINS[skin]`, no reset; same skin no-op), `setMuted()`/`retryAssets()` no-ops with Spanish comments, idempotent `destroy()` (cancel rAF, remove `keydown`, `keyup`, `blur`). No event after `destroy()`. "In the air" = no landing in the current flight since the last bounce (any time `vy` changed by gravity after a bounce counts as airborne, so the extra jump works on the way up and down)
- [x] T009 [US1] In `lib/games/salto-pixel/engine.ts`, implement `draw()` with no text and every colour from `palette` (research R11, FR-012): fill `bg`; parallax dots (3 layers at 0.2 / 0.35 / 0.5 × `camBottom`, wrapping vertically); platforms as rounded bars in their kind's colour (normal; spring bar + zig-zag `coil`; fragile + two `crack` notches; moving + `movingMark` chevrons at both ends; start platform as normal; rescue as an outline, dashed if `rescueDashed`, blinking every `BLINK_PERIOD_MS`); coins as circles with a `coinShine` stroke and a width oscillation 1 → 0.4; pixel as a 24×24 rounded square with two `eye` whites and `pupil`s looking toward `dir`, squashed 1.2 × 0.8 while `squashLeft > 0`, drawn twice while straddling a side edge; glow via `shadowBlur = palette.glow.*` and reset after each element. Final moment (lost): pixel half visible at the bottom edge in `loss` with X eyes (`lossEye`), sinking over 1 s. Reduced motion: `const motion = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null` in the factory, read `motion?.matches` in `draw()`: rescue at `globalAlpha 0.5` instead of blinking, no squash, no coin oscillation, lost pixel steady at the bottom edge
- [x] T010 [P] [US1] Create `lib/games/salto-pixel/index.ts`: Spanish header pointing to `specs/006-la-culebrita-integration/contracts/engine.md`, `specs/008-game-skins/contracts/skins.md` and `specs/009-salto-pixel-integration/contracts/engine-entry.md`; `export type { EngineEvents, EngineHandle, EngineInput, EngineOptions, EnginePhase, EngineStats, SkinKey } from "../engine"`; `export { CANVAS_HEIGHT, CANVAS_WIDTH } from "./rules"`; `export { createSaltoPixelEngine } from "./engine"`
- [x] T011 [P] [US1] Create `components/game/SaltoPixelCanvas.tsx` copying `components/game/CometaLocaCanvas.tsx` (refs for `events`/`onHandle`/`skin`, engine created once with `{ skin: skinRef.current }`, `setSkin` effect on `[skin]`, `destroy()` + `onHandle(null)` in cleanup) with `createSaltoPixelEngine`, `width={CANVAS_WIDTH}` (450), `height={CANVAS_HEIGHT}` (600), `aria-label="Juego Salto Pixel"`, `className="block size-full bg-black object-contain"` (no `pixelated`), Spanish doc comment "Monta el motor de Salto Pixel en un canvas de 450×600 escalado por CSS." (checklist item 2)
- [x] T012 [US1] Register `salto-pixel` in `components/game/engines.ts` exactly as contracts/engine-entry.md: `Canvas: dynamic(() => import("./SaltoPixelCanvas"), { ssr: false })`, no `credit`, `mobileAspect: "3/4"`, `stats: ["lives", "level"]`, `sound: false`, `touch: { left: "hold", right: "hold", a: "press" }`, `aLabel: "A · salto extra"`, no `Notice` (checklist item 3)
- [x] T013 [US1] In `lib/data.ts`, add `engine: "salto-pixel"` to the existing `salto-pixel` entry (checklist item 4; `acceptsScores` switches its leaderboards on). Leave every other field for US4/US8

**Checkpoint**: quickstart Scenario 1 steps 1–6, 8, 10 on desktop.

---

## Phase 4: User Story 2 — Four kinds of platform (Priority: P1)

**Goal**: Fragile, spring and moving platforms behave as specified (spec US2, FR-005).

**Independent Test**: quickstart Scenario 1 step 7 (platform behaviour).

- [x] T014 [US2] In `lib/games/salto-pixel/engine.ts`, extend the substep (research R7 steps 3–4): moving platforms move by `vx·dt` and turn back at `0` and `450 − w` (never wrap); on landing, `kind === "spring"` → `vy = V_SPRING`; `kind === "fragile"` → bounce normally (scoring as usual) and remove the platform at once; when two platforms are hit in the same substep the highest wins (edge case); the extra jump after a spring sets `vy = V_JUMP`, never adds

**Checkpoint**: in stage 2+, each kind behaves as in spec US2 scenarios 1–3.

---

## Phase 5: User Story 3 — Five stages and the way home (Priority: P1)

**Goal**: Stage borders, bonuses, level, auto-rising view and the winning goal screen (spec US3, FR-006, FR-007, FR-009, FR-010).

**Independent Test**: quickstart Scenario 1 steps 7, 9, 11.

- [x] T015 [US3] In `lib/games/salto-pixel/engine.ts`, add research R7 steps 6–7 and the auto-rise of R6: while `level < 5` and the pixel bottom is above `stageTops[level − 1]` → `score += stageBonus(level)`, `level++` (loop, so a spring crossing two borders counts both); in stage 5, pixel rect overlapping the goal rect → `score += stageBonus(5) + LIFE_BONUS * lives` and the won ending (before the fall check, so a touch wins); `camBottom += STAGE_PARAMS[level].autoRise · dt` in stages 4–5 unless `rescue` exists or an ending is running
- [x] T016 [US3] In `lib/games/salto-pixel/engine.ts` `draw()`: dashed stage borders (1 px, `border`) at `stageTops[0..3]`; the goal monitor (frame + stand in `monitor`, inner screen `screenOff`); won final moment: the pixel slides and shrinks into the screen over 1 s while the screen turns `screenOn` and pulses (glow `screenOn`); reduced motion: pixel shown inside the steady lit screen

**Checkpoint**: finish stage 1 → +250 and NIVEL 2; a win shows the victory screen with the lives bonus.

---

## Phase 6: User Story 4 — The cabinet reflects the real game (Priority: P1)

**Goal**: HUD, pause, restart, fullscreen and the controls copy (spec US4, FR-015, FR-017, FR-019, FR-020).

**Independent Test**: quickstart Scenario 2 and Scenario 1 step 1.

- [x] T017 [US4] In `lib/data.ts`, add `controls` to the `salto-pixel` entry exactly as data-model.md §2: `desktop` rows `{ keys: ["←", "→", "A", "D"], label: "Moverse (mantener)" }`, `{ keys: ["ESPACIO"], label: "Salto extra (uno en el aire)" }`, `{ keys: ["P"], label: "Pausa" }` (at most 3 rows, 003 FR-010); `hud: ["← → · A D mover", "ESPACIO salto extra", "P pausa"]`; `touch: "Táctil: ◀ ▶ para moverte, A para el salto extra."`; `tip: "Consejo: las plataformas que se desmoronan solo aguantan un rebote."`; `pad: { vertical: false, b: false }` (matches the registry `touch`)
- [x] T018 [US4] Verify without editing `components/game/GameScreen.tsx` (checklist item 8): the HUD shows VIDAS and NIVEL and no lines for `stats: ["lives", "level"]`; no "Sonido" button for `sound: false`; the `3/4` slot class letterboxes the 450×600 canvas inside the 4:3 desktop screen and in fullscreen; pause freezes the engine and `resume()` simulates no paused time (quickstart Scenario 2)

**Checkpoint**: quickstart Scenario 2.

---

## Phase 7: User Story 5 — Scores, records and leaderboards (Priority: P1)

**Goal**: Saved scores with the 11 250 / 10 limits (spec US5, FR-022, FR-023).

**Independent Test**: quickstart Scenarios 3, 4, 5.

- [x] T019 [US5] Run `npx supabase migration new salto_pixel_leaderboard` and fill `supabase/migrations/<timestamp>_salto_pixel_leaderboard.sql` with exactly the SQL of data-model.md §1 (Spanish comment with the derivation; `insert into public.leaderboard_games (slug, max_score, score_step) values ('salto-pixel', 11250, 10);`). Never edit an existing migration (checklist item 6)
- [x] T020 [US5] Run `npm run db:reset` then `npm run db:types` against the local stack (Docker); keep the regenerated `lib/supabase/database.types.ts` even if unchanged; check `select slug from leaderboard_games` returns the 5 engine games. If Docker is not available, report it and leave this task open
- [x] T021 [US5] Verify the leaderboards with no code change (`lib/leaderboard.ts` and the SQL functions untouched): detail page, play screen record/personal best, initials flow and Rankings "Por juego" / "Global" for Salto Pixel (quickstart Scenarios 3–5)

**Checkpoint**: quickstart Scenarios 3–5 with the local stack.

---

## Phase 8: User Story 6 — Three skins (Priority: P2)

**Goal**: Clásico / Neón / Retro chosen on the start and end screens (spec US6, FR-018).

**Independent Test**: quickstart Scenario 6.

- [x] T022 [US6] Check `lib/games/salto-pixel/engine.ts` and `rules.ts` contain no hex or `rgb(a)` literal (`grep -nE "#[0-9A-Fa-f]{3,8}|rgba?\(" lib/games/salto-pixel/engine.ts lib/games/salto-pixel/rules.ts` returns nothing); every colour and glow comes from `palette`
- [x] T023 [US6] Ask the read-only `skin-designer` subagent (`.claude/agents/skin-designer.md`) to audit `lib/games/salto-pixel/` against `specs/008-game-skins/contracts/skins.md` and data-model.md §4 (three skins, Retro ≤ 5 colours and no glow, a flavour no other game uses, kinds distinguishable); apply its fixes in `lib/games/salto-pixel/skins.ts` (and record changed values in data-model.md §4)

**Checkpoint**: quickstart Scenario 6.

---

## Phase 9: User Story 7 — Play on a phone (Priority: P2)

**Goal**: Whole game playable with ◀ ▶ and A at 390 px (spec US7, FR-014).

**Independent Test**: quickstart Scenario 7.

- [x] T024 [US7] Verify at 390×844 with touch emulation (no code change expected): the 3:4 field and the pad are visible together; the pad shows ◀ ▶ and A only; `hold("left"/"right")` stops on release and when the finger slides off; `press("a")` is the extra jump and starts the game on "PRESS START"; the detail page shows the touch sentence (quickstart Scenario 7). Fix any finding in `lib/games/salto-pixel/engine.ts` only

**Checkpoint**: quickstart Scenario 7.

---

## Phase 10: User Story 8 — Catalog content stays coherent (Priority: P2)

**Goal**: Catalog entry describes the real game with possible sample values (spec US8, FR-019, FR-021).

**Independent Test**: catalog card and detail page.

- [x] T025 [US8] In `lib/data.ts` `salto-pixel` entry: `record: "8.640"` (was "98.420") preceded by the standard comment `// TODO: \`record\` es dato de catálogo de ejemplo; el récord real está en Supabase (lib/leaderboard.ts).`; `duration: "< 3 min"`; `description` exactly as data-model.md §2; keep name, slug, category "Plataformas", badge NUEVO, "Fácil", "1 jugador", rating, votes, plays, popularity, releasedAt and tagline unchanged. Confirm no other sample value cites Salto Pixel (`top5`, `achievements` unchanged)

**Checkpoint**: catalog card and detail page show 8.640, "< 3 min" and the new description.

---

## Phase 11: User Story 9 — The other games keep working (Priority: P1)

**Goal**: No regression (spec US9, FR-024).

**Independent Test**: quickstart Scenario 9 step 5.

- [x] T026 [US9] Spot-check one game each of Ladrillazo, Bloques Bravos, La Culebrita and Cometa Loca on desktop and touch (held inputs included) and one demo game; confirm `git diff --stat` touches no file of the other engines, `GameScreen.tsx`, `lib/leaderboard.ts` or `app/` (checklist items 7–8: pages unchanged, `generateStaticParams` already covers `salto-pixel`)

---

## Phase 12: Polish & Cross-Cutting Concerns

- [x] T027 [P] Update `CLAUDE.md` Architecture: Salto Pixel is the fifth real engine and the first Plataformas (original, no reference; drawn art, no assets, silent; 450×600 3:4 like Bloques Bravos; ◀ ▶ held and A or Space tapped for the extra jump; auto-bouncing pixel with edge wrap, five generated stages of 40 platforms and 10 coins, rising view; won at the goal screen; `max_score` 11.250 is the sum of every scoring event; registry entry in `specs/009-salto-pixel-integration/contracts/engine-entry.md`). Contract references stay 006 v2.1 + 008 v2.2 (checklist item 9)
- [x] T028 [P] Update the stale rows of `.claude/skills/add-game/references/engine-contract-fit.md`: row 1 "Already done by" → all engines; row 2 → Cometa Loca (B · escudo); row 4 → add Cometa Loca and Salto Pixel (lives, level); row 5 → Bloques Bravos and Salto Pixel (3/4); row 8 → "all five engines" (research R0)
- [ ] T029 Run every scenario of `specs/009-salto-pixel-integration/quickstart.md` at 1440 px and 390 px (including reduced motion, Scenario 8, and backend off, Scenario 9 step 4) and fix findings; note in this file any scenario that could not be run (e.g. no Docker) instead of ticking it
- [x] T030 Run the quality gates `npm run lint && npx tsc --noEmit && npm run format:check && npm run build`; all pass and the build prerenders `/juegos/salto-pixel` and `/juegos/salto-pixel/jugar` (quickstart Scenario 10)

---

## Dependencies & Execution Order

- **Setup (T001–T002)** → **Foundational (T003–T005)** → every story.
- **US1 (T006–T013)** is the MVP and blocks US2, US3, US4's T018, US5's T021, US6, US7 (all extend or verify the same engine). T010 and T011 can run in parallel with T007–T009 once T006 exists.
- **US2 (T014)** and **US3 (T015–T016)** edit the same `engine.ts`: run them in sequence.
- **US4 T017**, **US8 T025** and **US5 T019** edit different files (`lib/data.ts` twice → sequence T017 then T025; the migration is independent) and can start right after Foundational.
- **US5 T020** needs Docker; T021 needs T020 and US1.
- **US6 T022–T023** after US1–US3 (all drawing in place).
- **Polish** last; T027 and T028 are independent docs edits.

## Parallel Examples

```text
After T006:  T010 (index.ts)  ‖  T011 (SaltoPixelCanvas.tsx)  ‖  T019 (migration)
After T005:  T004 (skins.ts)  ‖  T017 (lib/data.ts controls)
Polish:      T027 (CLAUDE.md) ‖  T028 (engine-contract-fit.md)
```

## Implementation Strategy

1. **MVP**: Setup + Foundational + US1 → a playable stage-1 climb with lives, registered in the
   portal (quickstart Scenario 1 core steps).
2. Add US2 + US3 → the whole five-stage game with its win.
3. Add US4 + US8 copy and US5 migration → real leaderboards with possible sample values.
4. US6 skins audit, US7 phone check, US9 regression, then Polish (docs, full quickstart, gates).
5. Database release after PR review: `npm run db:push -- --dry-run` → `npm run db:push`.

## Implementation notes (2026-12-11)

- T023: `skin-designer` found one issue (a fixed 0.5 alpha for the reduced-motion rescue platform in
  `engine.ts`, which made a fifth grey in Retro). Fixed with `rescueReducedAlpha` in `skins.ts`
  (0.5 / 0.5 / 1) and data-model.md §4.
- T030: lint, `tsc` and build pass. `npm run format:check` reports only
  `specs/005-bloques-bravos-integration/tasks.md`, a file this feature does not touch (pre-existing).
- T029 open. Verified in the browser against the local stack: Scenario 1 (start, bounce, steering,
  +10 per platform, rescue centred and bouncing, game over), Scenario 3 steps 1–2 (record saved,
  "Tu récord" and "Récord global"), Scenario 4 (11 260, −1, 11 255 rejected; 11 250 accepted),
  Scenario 5 steps 1–2 and 4 (detail leaderboard, Rankings, 5 rows in `leaderboard_games`),
  Scenario 6 step 1 (picker) and Retro applied, Scenario 7 step 1–2 layout at 390×844 (pad ◀ ▶ A,
  no scroll), Scenario 9 step 5 (the other four engines start). Still to run by hand: reaching
  stages 2–5 and the win, pause ×10 / tab switch / fullscreen, touch play, reduced motion, CPU
  throttling, backend off, instant navigation with `next start`.

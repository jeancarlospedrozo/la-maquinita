---
description: "Task list for the Bloques Bravos integration"
---

# Tasks: Bloques Bravos Integration (real falling-blocks game with leaderboard)

**Input**: Design documents from `specs/005-bloques-bravos-integration/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/engine.md](./contracts/engine.md),
[quickstart.md](./quickstart.md)

**Tests**: Not requested (the project has no test suite). Each phase ends with the matching
manual scenario from [quickstart.md](./quickstart.md); the quality gates run in the last phase.

**Source of truth for gameplay**: `references/tetris/game.js`. Port logic and constants verbatim
unless a task (or research R8) says otherwise. Never edit `references/`.

**Organization**: The contract generalization comes first (Foundational) and is checked against
Ladrillazo (US5) before the new game is built. Then one phase per user story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: User story from spec.md (US1–US5)

---

## Phase 1: Setup

- [x] T001 Create the folder `lib/games/bloques-bravos/` for the framework-free engine (no React or Next.js imports anywhere under `lib/games/`); confirm `references/**` stays ignored by `eslint.config.mjs` and `.prettierignore` (it is today)

---

## Phase 2: Foundational — engine contract v2 (blocks every story)

**Purpose**: Generalize the play screen as specified in [contracts/engine.md](./contracts/engine.md) while Ladrillazo and the demo games behave exactly as before (FR-001–FR-006, research R1–R7).

**⚠️ CRITICAL**: No Bloques Bravos work starts until this phase and the US5 check pass.

- [x] T002 Create `lib/games/engine.ts` (no imports, no side effects) exporting the contract types verbatim from contracts/engine.md: `EngineKey` (for now only `"ladrillazo"`; `"bloques-bravos"` is added in T018), `EngineInput = "left" | "right" | "up" | "down" | "a" | "b"`, `EnginePhase` (same 6 values as today), `EngineStats = { score: number; lives?: number; level?: number; lines?: number }`, `EngineEvents` (same 6 callbacks, `onStats(stats: EngineStats)`), `EngineHandle` with `start, restart, pause, resume, press(input), hold(input, down), setMuted, retryAssets, destroy` (no `action`, no `setDirection`), with the Spanish doc comments moved from `lib/games/ladrillazo/index.ts`
- [x] T003 Update `lib/games/ladrillazo/index.ts`: delete its local type declarations and `export type { … } from "../engine"` instead; keep `export { createLadrillazoEngine } from "./engine"`; update the header comment to point to `specs/005-bloques-bravos-integration/contracts/engine.md`
- [x] T004 Update the handle returned by `createLadrillazoEngine` in `lib/games/ladrillazo/engine.ts`: replace `action: doAction` and `setDirection(d)` with `press(input)` (`"a"` → `doAction()`, others ignored) and `hold(input, down)` (`"left"`/`"right"` set two booleans `holdLeft`/`holdRight` and `touchDirection = (holdRight ? 1 : 0) − (holdLeft ? 1 : 0)`; others ignored); `onBlur()` clears both booleans; import types from `../engine`. Physics, keys, pointer input, stats (`{ score, lives, level }`) and phases unchanged
- [x] T005 [P] Create `components/game/LadrillazoNotice.tsx` (`"use client"`): move `EngineNotice` out of `components/game/GameScreen.tsx` with identical markup and Spanish texts ("TOCA O PULSA A PARA LANZAR", "PULSA ESPACIO O HAZ CLIC PARA LANZAR", "NIVEL {n} COMPLETADO", "Toca o pulsa A para continuar", "Pulsa Espacio o haz clic para continuar"), default export taking `EngineNoticeProps` `{ phase, stats, onPress }`; level is `stats.level ?? 1`; the continue button calls `onPress("a")` and keeps `tabIndex={-1}`
- [x] T006 Rewrite `components/game/engines.ts`: import shared types from `@/lib/games/engine` and re-export `EngineKey`; export `EngineCanvasProps`, `EngineNoticeProps` and `EngineDef` exactly as in contracts/engine.md; `engines: Record<EngineKey, EngineDef>` with the `ladrillazo` entry `{ Canvas: dynamic(() => import("./LadrillazoCanvas"), { ssr: false }), credit: "Gráficos: Petraheim", mobileAspect: "4/3", stats: ["lives", "level"], sound: true, touch: { left: "hold", right: "hold", a: "press" }, aLabel: "A · lanzar", Notice: LadrillazoNotice }` (plain import of `./LadrillazoNotice`: a tiny client component, no lazy loading so the notice never flashes)
- [x] T007 [P] In `lib/data.ts`, type `Game.engine` as `EngineKey` with `import type { EngineKey } from "@/lib/games/engine"` (keep the Spanish doc comment); `components/game/LadrillazoCanvas.tsx` keeps importing `EngineCanvasProps` from `./engines` (adjust only if the type path changed)
- [x] T008 Generalize the game screen in `components/game/GameScreen.tsx` (research R3, R4, R6, R7): import types from `@/lib/games/engine`; `const def = engine ? engines[engine] : null`; replace `lives`/`engineLevel` engine state with one `stats: EngineStats` state (demo mode keeps its simulated `lives`/score); add a literal class map `SCREEN_CLASSES: Record<"4/3" | "3/4", string>` with `"4/3": "aspect-[4/3] [:fullscreen_&]:w-[min(100%,calc((100dvh-15rem)*4/3))]"` and `"3/4": "aspect-[3/4] [:fullscreen_&]:w-[min(100%,calc((100dvh-15rem)*3/4))] lg:[:fullscreen_&]:w-[min(100%,calc((100dvh-15rem)*4/3))]"`, used with `bg-black [:fullscreen_&]:mx-auto` for engine games (demo keeps `lm-stripes-dark aspect-[3/4]`, `lg:aspect-[4/3]` stays for all); HUD stat list `def?.stats ?? ["lives", "level"]` rendered after the score: desktop `HudBox` "VIDAS" (`Lives`), "LÍNEAS" (`font-pixel text-[28px] text-cyan`, 3 digits zero-padded), "NIVEL" (2 digits, as today); mobile row: hearts, `LN 012`, `LV 01` (grid columns follow the list length); hide the mobile ♪ button and the desktop "♪ Sonido" `CtrlButton` when `def && !def.sound`; render `def.Notice` with `{ phase: enginePhase, stats, onPress: (i) => engineRef.current?.press(i) }` while `state === "playing"`; remove the inline `EngineNotice`; `start()` resets `stats` to `{ score: 0 }` plus `lives: 3` / `lines: 0` / `level: 1` only for the stats in `def.stats` (demo: lives + level as today), and the end-screen `shownLives` logic applies only when the list includes `"lives"`
- [x] T009 Generalize `TouchControls` in `components/game/GameScreen.tsx` (research R9, contracts/engine.md "GameScreen behaviour"): props `buttons: Partial<Record<EngineInput, "hold" | "press">>`, `aLabel`, `onStart?` (A on "PRESS START"), `onPress?(i)`, `onHold?(i, down)`; `"hold"` buttons get `touch-none select-none` and on `pointerdown` call `e.currentTarget.releasePointerCapture(e.pointerId)` (touch pointers are captured implicitly, which would delay `pointerleave` until the finger lifts) and send `onHold(i, true)` and `onHold(i, false)` on `pointerup`, `pointercancel` and `pointerleave`; `"press"` buttons call `onPress(i)` on click; only listed buttons render (keep the 3×3 grid with empty cells). Engine games pass `def.touch`, `def.aLabel` and handlers that call `engineRef.current?.press/hold` only while `state === "playing"`; demo games derive `buttons` from `controls.pad` (`left`, `right`, `a`, plus `up`/`down` if `pad.vertical`, `b` if `pad.b`) with no handlers except A → start, keeping aria labels "Arriba", "Abajo", "Izquierda", "Derecha", "B · escudo", "A · disparar"
- [x] T010 Run `npx tsc --noEmit` and `npm run lint`; fix every error (the format/lint hook already ran on each edit)

**Checkpoint**: Contract v2 in place; only Ladrillazo is registered.

---

## Phase 3: User Story 5 — Ladrillazo keeps working exactly as before (Priority: P1)

**Goal**: Prove the generalization changed nothing visible (spec US5, SC-002).

**Independent Test**: quickstart Scenario 8.5 and 8.6.

- [ ] T011 [US5] Run `specs/002-arkanoid-integration/quickstart.md` scenarios 1–4 and `specs/004-game-leaderboard/quickstart.md` on `/juegos/ladrillazo/jugar` at 1440 px and 390 px: 4:3 screen on mobile, ◀ ▶ + A only, hearts + NIVEL, "PULSA ESPACIO…" and "NIVEL N COMPLETADO" notices, ♪ Sonido mutes, "¡VICTORIA!" unchanged; then `/juegos/cometa-loca/jugar` (demo): 3:4 placeholder, simulated score/lives, ▲ ▼ and B shown, Sonido shown. Fix any regression in `components/game/GameScreen.tsx` or `lib/games/ladrillazo/engine.ts` before continuing

**Checkpoint**: Safe to add the second engine.

---

## Phase 4: User Story 1 — Play Bloques Bravos for real (Priority: P1) 🎯 MVP

**Goal**: The real falling-blocks game is playable from `/juegos/bloques-bravos/jugar` with the keyboard (spec US1, FR-007–FR-012, FR-015).

**Independent Test**: quickstart Scenario 1.

- [X] T012 [P] [US1] Create `lib/games/bloques-bravos/pieces.ts` (pure, no side effects): `COLS = 10`, `ROWS = 20`, `BLOCK = 30`, `MAX_SCORE = 999999`, `LINE_SCORES = [0, 100, 300, 500, 800]`, `KICKS = [0, -1, 1, -2, 2]`, `PIECES` copied verbatim from `references/tetris/game.js` (index 1–8: I, O, T, S, Z, J, L, tuerca `[[8,8,8],[8,0,8],[8,8,8]]`), `COLORS` per data-model.md (I `#00E5FF`, O `#FFD60A`, T `#FF2E88`, S `#39FF14`, Z `#FF3B3B`, J `#4D7CFF`, L `#FF9F1C`, tuerca `#A59FC7`), and helpers `createBoard()`, `randomPiece()` (type `1 + floor(Math.random() × 8)`, shape copied, `x = floor(COLS / 2) − floor(width / 2)`, `y = 0`; called only at runtime), `rotateCW(shape)` (transpose + reverse), `collide(board, shape, ox, oy)` (out of left/right/bottom or overlapping; rows above 0 allowed), `dropIntervalFor(level) = max(100, 1000 − (level − 1) × 90)`
- [X] T013 [US1] Create the game core of `createBloquesBravosEngine(canvas, events, options?)` in `lib/games/bloques-bravos/engine.ts` (research R8, data-model "Bloques Bravos engine state"): state `board`, `current`, `next`, `score`, `lines`, `level`, `dropInterval`, `dropAccum`, `phase: "idle" | "playing" | "lost"`, `paused`, `ended`, `destroyed`, `lastTime`; `addScore(n)` = `score = Math.min(MAX_SCORE, score + n)` used for every point; `tryRotate` with `KICKS`; `merge`; `clearLines` bottom-up splice/unshift, scoring `LINE_SCORES[cleared] × level` with the level **before** `level = floor(lines / 10) + 1`, then `dropInterval = dropIntervalFor(level)`; `softDrop` (+1 and move, or lock); `hardDrop` (+2 × rows to the ghost, then lock); `lockPiece` → merge, clear, spawn; `spawn` promotes `next`, draws a new `next`, and on collision sets phase `lost`, emits `onPhase("lost")` and `onEnd({ score, won: false })` exactly once; rAF loop with `dt = min(100, ts − lastTime)` (`lastTime` null after resume → no simulation), gravity when `dropAccum ≥ dropInterval` then `dropAccum = 0`, only while `playing` and not paused; `emitStats()` sends `{ score, lines, level }` only when a value changed (and once after start/restart); handle `start()` (idle → playing, no-op before ready or if not idle), `restart()` (any → fresh session, playing, clears pause and holds), `pause()`, `resume()`, `setMuted` and `retryAssets` as no-ops, `destroy()` idempotent (cancel rAF, remove listeners, no event after). First animation frame emits `onProgress(1, 1)` then `onReady()`; `onError` is never called
- [X] T014 [US1] Add drawing to `lib/games/bloques-bravos/engine.ts` (research R10): logical canvas 450×600; clear with `#0B0B1A` for the board area (x 0–300) and `#06060F` for the side column (x 300–450); grid lines `#2A2347` width 0.5 as in the source's `drawGrid`; a 1 px `#2A2347` edge between board and column; `drawBlock` as in the source (inset 1 px, top highlight `rgba(255,255,255,0.12)` 4 px, tuerca centre dot `rgba(0,0,0,0.25)` radius `0.18 × size`); locked board, ghost at alpha 0.2, current piece; next-piece box 120×120 at x 315, y 15 (outline `#2A2347`), piece centred with the source's `drawNext` offsets at 30 px; in `idle` draw the empty board and the next piece; **no text** anywhere
- [X] T015 [US1] Add keyboard input to `lib/games/bloques-bravos/engine.ts` (contracts/engine.md "Inputs per engine"): window `keydown`/`keyup`/`blur` listeners added in the factory and removed in `destroy()`; active only when `phase === "playing"` and not paused; ignore any keydown with `e.timeStamp ≤ ignoreKeysBefore` (set to `performance.now()` in `start()`/`restart()`); `preventDefault()` for `ArrowLeft`, `ArrowRight`, `ArrowDown`, `ArrowUp`, `Space` while active; `ArrowLeft`/`ArrowRight` move one column if free (OS repeat allowed), `ArrowDown` → `softDrop()` (repeat allowed), `ArrowUp`/`KeyX` → `tryRotate()` only when `!e.repeat`, `Space` → `hardDrop()` only when `!e.repeat`; no handling of `KeyP`, `KeyT` or Escape; `press("up")` → rotate, `press("a")` → hard drop (touch, same active rule)
- [X] T016 [US1] Create `lib/games/bloques-bravos/index.ts`: `export type { EngineEvents, EngineHandle, EnginePhase, EngineStats, EngineInput } from "../engine"` and `export { createBloquesBravosEngine } from "./engine"`, with a header comment pointing to this feature's contract
- [X] T017 [P] [US1] Create `components/game/BloquesBravosCanvas.tsx` following `components/game/LadrillazoCanvas.tsx` (refs for events/onHandle, engine created once in an effect with `[]`, cleanup `destroy()` + `onHandle(null)`): `<canvas width={450} height={600} aria-label="Juego Bloques Bravos" className="block size-full bg-black object-contain" />` (no `pixelated`)
- [X] T018 [US1] Register the engine: add `"bloques-bravos"` to `EngineKey` in `lib/games/engine.ts` and the entry in `components/game/engines.ts`: `{ Canvas: dynamic(() => import("./BloquesBravosCanvas"), { ssr: false }), mobileAspect: "3/4", stats: ["lines", "level"], sound: false, touch: { left: "hold", right: "hold", up: "press", down: "hold", a: "press" }, aLabel: "A · caída instantánea" }` (no `credit`, no `Notice`)
- [X] T019 [US1] Upgrade the `bloques-bravos` entry in `lib/data.ts` (research R11): add `engine: "bloques-bravos"`; keep slug, name, category Puzzle, tagline and visuals; keep `record: "456.900"` (and leave the home `top5` row "Bloques Bravos 456.900" in `lib/data.ts` unchanged: both ≤ 999.999, step 1, FR-018) with the comment `// TODO: \`record\` es dato de catálogo de ejemplo; el récord real está en Supabase (lib/leaderboard.ts).`; set `description`to "Ocho piezas caen sin parar, y una es la tuerca: un anillo con un hueco que no se rellena. Completa líneas para limpiarlas; cada 10 líneas sube el nivel y todo cae más rápido."; add`controls`: `desktop` `[{ keys: ["←", "→", "↓"], label: "Mover · bajar rápido" }, { keys: ["↑", "X", "P"], label: "Rotar · Pausa" }, { keys: ["ESPACIO"], label: "Caída instantánea" }]`(rows adjusted during implementation: with`["ESPACIO", "P"]` the key column widened and the labels wrapped to 3 lines, pushing the detail page 26 px past 1440 px, FR-017)`, `hud` `["← → mover · ↓ bajar", "↑ X rotar", "ESPACIO caer · P pausa"]`, `touch`"Táctil: ◀ ▶ mover, ▲ rotar, ▼ bajar, A caída instantánea.",`tip`"Consejo: el hueco de la tuerca no se rellena; colócala donde no tape una línea.",`pad` `{ vertical: true, b: false }`
- [ ] T020 [US1] Run quickstart Scenario 1 at 1440 px (`npm run dev`), timing detail page → first falling piece (< 10 s, SC-001); compare scoring, rotation kicks, level speed and game over with `references/tetris/` opened side by side (`python3 -m http.server` inside `references/tetris/`); fix differences in `lib/games/bloques-bravos/`

**Checkpoint**: MVP — Bloques Bravos plays with the keyboard; scores already go through the existing record flow (saving needs US3).

---

## Phase 5: User Story 2 — The cabinet reflects the real game (Priority: P1)

**Goal**: HUD, pause, restart, fullscreen and copy match the real game; no lives, no Sonido (spec US2, FR-002, FR-003, FR-014, FR-016, FR-017).

**Independent Test**: quickstart Scenario 2.

- [X] T021 [US2] In `components/game/GameScreen.tsx`, check that the HUD shows `999.999` (6 digits with dot, `fmtHud`) without overflow in the desktop "PUNTUACIÓN" box and the mobile row next to `LN 000` and `LV 00`; adjust sizes only if it overflows (session reset by stats was done in T008)
- [ ] T022 [US2] Run quickstart Scenario 2 and spec US2 scenarios 1–7 at 1440 px and 390 px: LÍNEAS/NIVEL update at once, no VIDAS, no ♪ button anywhere, pause/resume 10× with no fall during pause, tab switch pauses, fullscreen keeps board + next piece undistorted (desktop 4:3 and mobile 3:4 width formulas), Reiniciar → 000.000 / 000 / 01; detail page controls panel shows the 3 rows and the page stays ≤ 1440 px

---

## Phase 6: User Story 3 — Scores, records and leaderboards (Priority: P1)

**Goal**: Bloques Bravos accepts scores up to 999 999 and appears in every leaderboard (spec US3, FR-019, FR-020; data-model "Leaderboard limits").

**Independent Test**: quickstart Scenarios 3, 4 and 5.

- [X] T023 [US3] Run `npx supabase migration new bloques_bravos_leaderboard` and put only this in the new `supabase/migrations/<timestamp>_bloques_bravos_leaderboard.sql`: a Spanish comment with the cap reasoning ("Bloques Bravos: juego sin fin; tope de marcador 999.999 (≈ 310 líneas solo con tetris, puntuación ≈ 10·N² + 90·N). El motor nunca supera el tope. Paso 1 porque la bajada suave suma de 1 en 1.") and `insert into public.leaderboard_games (slug, max_score, score_step) values ('bloques-bravos', 999999, 1);`. Do not edit the existing migration, `scores`, the RPC functions or `lib/leaderboard.ts`
- [X] T024 [US3] With Docker running: `npm run db:start` (if stopped), `npm run db:reset`, `npm run db:types`; keep the regenerated `lib/supabase/database.types.ts` in the change even if unchanged; verify `select slug, max_score, score_step from public.leaderboard_games` returns `ladrillazo 1500 10` and `bloques-bravos 999999 1`
- [ ] T025 [US3] Point `.env.local` to the local stack and run quickstart Scenarios 3, 4 and 5 (initials flow, save/error/retry, `submit_score` with 1000000 and −1 rejected, 999999 accepted, detail page / play screen / Rankings "Por juego" and "Global"); restore the remote values in `.env.local` afterwards

---

## Phase 7: User Story 4 — Play on a phone (Priority: P2)

**Goal**: The whole game is playable with the touch pad at 390 px (spec US4, FR-013, SC-006; research R9).

**Independent Test**: quickstart Scenario 6.

- [X] T026 [US4] Implement `hold(input, down)` in `lib/games/bloques-bravos/engine.ts` (research R9): `left`/`right` move once on press, then repeat every 50 ms after a 170 ms delay; `down` soft-drops once on press, then every 50 ms (each step +1); timers advance with the game-loop `dt` (frozen while paused), only while `playing`; release, window `blur`, `pause()` and `restart()` clear every hold; `up`, `a`, `b` ignored by `hold`
- [ ] T027 [US4] Run quickstart Scenario 6 with touch emulation at 390×844: 3:4 screen, board + next piece + pad visible without page scroll, pad shows ◀ ▶ ▲ ▼ A and no B, holds repeat and stop on release or slide-off, ▲ rotates once, A hard-drops, A on "PRESS START" starts; detail page touch sentence correct

---

## Phase 8: Polish & cross-cutting

- [X] T028 [P] Update `CLAUDE.md` → Architecture: real engines follow `specs/005-bloques-bravos-integration/contracts/engine.md` (contract v2: shared types in `lib/games/engine.ts`, `press`/`hold` inputs, registry fields `mobileAspect`, `stats`, `sound`, `touch`, `aLabel`, `Notice`); mention Bloques Bravos (ported from `references/tetris/`, drawn blocks, no assets, score capped at 999.999) next to Ladrillazo; keep the `/add-game` pointer
- [ ] T029 Run quickstart Scenarios 7 and 8 (blur, Salir with no surviving loop/listener, resize/rotate, CPU throttling, instant navigation with `npm run build && npx next start`, title fit at 390/1440, language check, backend off)
- [X] T030 Run the quality gates `npm run lint && npx tsc --noEmit && npm run format:check && npm run build`; all pass and the build prerenders `/juegos/bloques-bravos` and `/juegos/bloques-bravos/jugar`
- [ ] T031 Leave the release step for after PR review (do not run now): `npm run db:push -- --dry-run` must list only `<timestamp>_bloques_bravos_leaderboard`, then `npm run db:push`

---

## Dependencies & execution order

- **Setup (T001)** → **Foundational (T002–T010)** → **US5 check (T011)** → **US1 (T012–T020)**.
- **US2 (T021–T022)** and **US3 (T023–T025)** depend on US1 and are independent of each other (different files: `GameScreen.tsx` vs migration/DB).
- **US4 (T026–T027)** depends on US1 (engine file) and on T009 (pad wiring).
- **Polish (T028–T031)** after all stories.

Within Foundational: T002 → T003 → T004; T005 and T007 in parallel after T002; T006 after T005; T008 → T009 (same file) after T006; T010 last.
Within US1: T012 ∥ T017; T013 → T014 → T015 (same file) after T012; T016 after T013; T018 after T016 and T017; T019 after T018; T020 last.

## Parallel examples

```text
Foundational: T005 (LadrillazoNotice.tsx) ∥ T007 (lib/data.ts type)
US1:          T012 (pieces.ts) ∥ T017 (BloquesBravosCanvas.tsx)
After US1:    US2 (T021–T022) ∥ US3 (T023–T025)
Polish:       T028 (CLAUDE.md) ∥ T029 (manual scenarios)
```

## Implementation strategy

1. **MVP**: Setup + Foundational + US5 check + US1 → Bloques Bravos playable on desktop, Ladrillazo unchanged.
2. Add US2 (cabinet polish) and US3 (leaderboard row + checks) → feature complete on desktop.
3. Add US4 (touch repeat) → mobile complete.
4. Polish, gates, PR. `db:push` only after review.

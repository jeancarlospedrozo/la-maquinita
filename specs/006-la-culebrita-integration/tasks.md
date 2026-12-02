---
description: "Task list for the La Culebrita integration"
---

# Tasks: La Culebrita Integration (original snake game with leaderboard)

**Input**: Design documents from `specs/006-la-culebrita-integration/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/engine.md](./contracts/engine.md),
[quickstart.md](./quickstart.md)

**Tests**: Not requested (the project has no test suite). Each phase ends with the matching
manual scenario from [quickstart.md](./quickstart.md); the quality gates run in the last phase.

**Source of truth for gameplay**: there is no reference game. Rules come from spec.md (FR-001–
FR-013, clarifications) and research R1–R11. Patterns (loop, start-key guard, `destroy()`) follow
`lib/games/bloques-bravos/engine.ts`.

**Organization**: The contract v2.1 step (A button can be held) comes first and is checked
against Ladrillazo and Bloques Bravos (US5) before the new game is built. Then one phase per user
story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: User story from spec.md (US1–US5)

---

## Phase 1: Setup

- [x] T001 Delete the untracked folder `public/games/snake-assets/` (`fruits.png`, `sprites.js`: third-party sprites from another company's snake game, spec FR-017); confirm first with `git status` that it is untracked and contains only those two files, and that nothing in `app/`, `components/` or `lib/` references `snake-assets`
- [x] T002 [P] Create the folder `lib/games/la-culebrita/` for the framework-free engine (no React or Next.js imports anywhere under `lib/games/`)

---

## Phase 2: Foundational — engine contract v2.1 (blocks every story)

**Purpose**: Let a game hold the touch pad's A button (research R0, contracts/engine.md "GameScreen behaviour") while Ladrillazo and Bloques Bravos keep tapping it.

**⚠️ CRITICAL**: No La Culebrita work starts until this phase and the US5 check pass.

- [x] T003 In `TouchControls` of `components/game/GameScreen.tsx`, make the A button follow `buttons.a`: keep `onClick={onA}` for "PRESS START" in every mode; when `buttons.a === "hold"`, the caller passes `onA` only while `state === "start"` (not `press("a")` while playing) and the A button also spreads `wire("a")` so it sends `onHold("a", true)` on `pointerdown` (after releasing pointer capture, as the other hold buttons) and `onHold("a", false)` on `pointerup`, `pointercancel` and `pointerleave`, and gets `touch-none select-none`; when `buttons.a` is `"press"` or absent, markup and behaviour stay exactly as today (`onA` → `start` on "PRESS START", `engineRef.current?.press("a")` while playing). Update the `onA` expression at the `<TouchControls … />` call site accordingly (`def.touch.a === "hold"` → `state === "start" ? start : undefined`). Keep the A button's classes, size, glow and `aria-label={aLabel}`
- [x] T004 Update the header comments that cite the contract to `specs/006-la-culebrita-integration/contracts/engine.md` in `lib/games/engine.ts` and `components/game/engines.ts` (comments only)
- [x] T005 Run `npx tsc --noEmit` and `npm run lint`; fix every error

**Checkpoint**: Contract v2.1 in place; registry still has only Ladrillazo and Bloques Bravos.

---

## Phase 3: User Story 5 — The other games keep working (Priority: P1)

**Goal**: Prove the A-button change altered nothing for the existing games (spec US5, SC-002).

**Independent Test**: quickstart Scenario 8.5.

- [x] T006 [US5] With `npm run dev` at 390×844 touch emulation, check `/juegos/ladrillazo/jugar` (A starts from "PRESS START", A launches the ball and continues after "NIVEL N COMPLETADO") and `/juegos/bloques-bravos/jugar` (A starts, A hard-drops once per tap); check a demo game (e.g. `/juegos/cometa-loca/jugar`) still shows its pad and A starts it. Fix any regression in `components/game/GameScreen.tsx` before going on

**Checkpoint**: Existing games unchanged — La Culebrita work can start.

---

## Phase 4: User Story 1 — Play La Culebrita for real (Priority: P1) 🎯 MVP

**Goal**: A real snake game in `/juegos/la-culebrita/jugar` with keyboard controls, fruit, golden fruit, levels, acceleration, crash/win with the 1-s final moment (spec US1, FR-001–FR-008, FR-012).

**Independent Test**: quickstart Scenario 1.

- [x] T007 [P] [US1] Create `lib/games/la-culebrita/rules.ts` (no imports from React/Next, no side effects): `COLS = 20`, `ROWS = 15`, `CELL = 40`, `CELLS = 300`, `CANVAS_WIDTH = 800`, `CANVAS_HEIGHT = 600`; `START_LENGTH = 3`, start cells row 7 at x = 5 (head), 4, 3, start direction `"right"`; `MAX_LEVEL = 10`, `FRUITS_PER_LEVEL = 10`; `levelFor(eaten) = Math.min(10, 1 + Math.floor(eaten / 10))`; `stepMsFor(level, accelerating) = (160 − 10 × (level − 1)) / (accelerating ? 2 : 1)` (160…70 ms, 35 ms minimum when accelerating); `fruitPoints(level) = 10 × level`; `GOLDEN_POINTS = 50`, `GOLDEN_MS = 5000`, `GOLDEN_BLINK_MS = 1500`, `BLINK_PERIOD_MS = 250` (visible 125 / hidden 125); `ENDING_MS = 1000`, `MAX_DELTA = 100`; `MAX_TURNS = 2`; type `Dir = "up" | "down" | "left" | "right"` with `DIR_VECTORS` and `OPPOSITE`; helpers `cellIndex(x, y) = y × 20 + x`, `cellX`, `cellY`; colour constants from the portal tokens (`INK "#0B0B1A"`, `LINE "#2A2347"`, `LIME "#39FF14"`, `PINK "#FF2E88"`, `GOLD "#FFD60A"`, `DANGER "#FF3B3B"` — only these tokens; shades and highlights are `SHADE = "rgba(0,0,0,0.3)"` and `HIGHLIGHT = "rgba(255,255,255,0.12)"` overlays, no extra hex colours, constitution II); `FRUIT_BITMAP`: an original 8×8 pixel-art berry as string rows (`.` empty, `b` body, `s` shade, `l` leaf, `w` shine), drawn at 5 px per pixel (research R11). Add a short Spanish header comment and a comment with the `max_score` 26650 derivation from data-model.md
- [x] T008 [US1] Create `lib/games/la-culebrita/engine.ts` with `createLaCulebritaEngine(canvas, events): EngineHandle` (types from `../engine`), following the structure of `lib/games/bloques-bravos/engine.ts`: state from data-model.md "La Culebrita engine state" (`snake: number[]` head first, `occupied: Uint8Array(300)`, `dir`, `turns` (max 2), `fruit`, `golden: { cell, left } | null`, `eaten` 0…297, `score` 0…26650, `level` 1…10, `accelerating`, `accum`, `ending: { won, left } | null`, `phase: "idle" | "playing" | "won" | "lost"`, `paused`, `ended`, `ready`, `destroyed`, `lastTime`, `ignoreKeysBefore`, `lastStats`); `emitStats()` sends `{ score, level }` only when one changed; `setPhase()`; `newSession()` (fresh snake, `dir "right"`, empty `turns`, `eaten 0`, `score 0`, `level 1`, `accum 0`, `golden null`, `ending null`, `ended false`, `paused false`, `accelerating false`, `lastStats null`, `lastTime null`, `ignoreKeysBefore = performance.now()`, then spawn the first fruit). The rAF loop: first frame fires `onProgress(1, 1)` and `onReady()` (no assets); `dt = min(time − lastTime, MAX_DELTA)`; nothing advances while paused or not playing
- [x] T009 [US1] In `lib/games/la-culebrita/engine.ts`, implement the rules (research R3–R5, R7): `queueTurn(d)` rejects `d` equal or opposite to the last queued direction (or `dir` if the queue is empty) and when 2 are queued; `step()` takes one queued turn, computes the next head, crashes outside the grid; `grows = next head === fruit`; the tail cell counts as free unless `grows`; entering an occupied cell crashes; otherwise move (pop tail unless growing, update `occupied`). On a normal fruit: `score += fruitPoints(level)` (level before eating), `eaten++`, `level = levelFor(eaten)`; if `snake.length === 300` → start the win ending; else place a new fruit on a random free cell excluding the golden fruit — if the golden fruit holds the only free cell, remove the golden fruit and use that cell; then if `eaten % 10 === 0` and no golden fruit is present, place one on a random free cell excluding the fruit with `left = GOLDEN_MS` (no free cell → none). Eating the golden fruit: `score += 50`, `golden = null`, no growth. `update(dt)`: if `ending`, decrease `ending.left`; at ≤ 0 call `finish()`; otherwise decrease `golden.left` (remove at ≤ 0), add `dt` to `accum` and `while (accum >= stepMsFor(level, accelerating) && !ending) { accum −= stepMs; step(); }`; `emitStats()`. Crash/win start `ending = { won, left: ENDING_MS }` and clear `turns` and `accelerating`. `finish()`: `emitStats()`, `setPhase(won ? "won" : "lost")`, and `onEnd({ score, won })` once (guard with `ended`). `Math.random()` only here
- [x] T010 [US1] In `lib/games/la-culebrita/engine.ts`, implement keyboard input and the handle (research R9, contracts/engine.md): `isActive = phase === "playing" && !paused && !ending && !destroyed`; `keydown` on `window`: when active, `preventDefault()` for `ArrowUp/Down/Left/Right` and `Space`; ignore if `e.timeStamp <= ignoreKeysBefore`; arrows and `KeyW/KeyA/KeyS/KeyD` → `queueTurn` unless `e.repeat`; `Space` → `accelerating = true`; `keyup` `Space` → `accelerating = false` always; `blur` → `accelerating = false`, `turns = []`. Handle: `start()` (only when ready and idle → `newSession()`, `setPhase("playing")`, `emitStats()`), `restart()` (any phase → same, discarding a pending ending without `onEnd`), `pause()` (`paused = true`, clear `accelerating`, `turns`), `resume()` (`paused = false`, `lastTime = null`), `press(input)` (`up/down/left/right` → `queueTurn` when active; others ignored), `hold(input, down)` (`"a"` only: `down` sets `accelerating` when active, release always clears), `setMuted()` and `retryAssets()` no-ops with Spanish comments, idempotent `destroy()` (cancel rAF, remove `keydown`, `keyup`, `blur` listeners). No event after `destroy()`
- [x] T011 [US1] In `lib/games/la-culebrita/engine.ts`, implement `draw()` with no text (research R8, R11, FR-006a, FR-008): fill `INK`; grid lines in `LINE` at 0.5 px; body segments in `LIME` as rounded squares inset 3 px, bridged to the next segment so the body reads as one tube; head slightly larger with two eyes (white with ink pupils) offset towards `dir`; normal fruit from `FRUIT_BITMAP` in pink tones centred in its cell with a soft pink glow (`shadowBlur` only on fruits and head, reset after); golden fruit with the same bitmap in gold plus a white sparkle and gold glow, blinking (hidden half of each 250 ms period) when `left < 1500`; final moment: crash → head alternates `DANGER`/normal every 125 ms; win → whole snake alternates `GOLD`/`LIME`. Reduced motion: create `const motion = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null` inside the factory and read `motion?.matches` in `draw()`: golden fruit drawn at `globalAlpha 0.5` instead of blinking in its last 1.5 s, crash head solid `DANGER`, win snake solid `GOLD`
- [x] T012 [P] [US1] Create `lib/games/la-culebrita/index.ts`: Spanish header comment pointing to `specs/006-la-culebrita-integration/contracts/engine.md`; `export type { EngineEvents, EngineHandle, EngineInput, EnginePhase, EngineStats } from "../engine"`; `export { CANVAS_HEIGHT, CANVAS_WIDTH } from "./rules"`; `export { createLaCulebritaEngine } from "./engine"`
- [x] T013 [P] [US1] Create `components/game/LaCulebritaCanvas.tsx` copying `components/game/BloquesBravosCanvas.tsx` (refs for `events`/`onHandle`, engine created once in an effect, `destroy()` + `onHandle(null)` in cleanup) with `createLaCulebritaEngine`, `width={CANVAS_WIDTH}` (800), `height={CANVAS_HEIGHT}` (600), `aria-label="Juego La Culebrita"`, `className="block size-full bg-black object-contain [image-rendering:pixelated]"`, Spanish doc comment "Monta el motor de La Culebrita en un canvas de 800×600 escalado por CSS."
- [x] T014 [US1] Add `"la-culebrita"` to `EngineKey` in `lib/games/engine.ts` and register it in `components/game/engines.ts` exactly as data-model.md: `Canvas: dynamic(() => import("./LaCulebritaCanvas"), { ssr: false })`, no `credit`, `mobileAspect: "4/3"`, `stats: ["level"]`, `sound: false`, `touch: { up: "press", down: "press", left: "press", right: "press", a: "hold" }`, `aLabel: "A · acelerar"`, no `Notice`
- [x] T015 [US1] Add the catalog entry to `games` in `lib/data.ts` (research R12), placed after "Ladrillazo": `slug: "la-culebrita"`, `name: "La Culebrita"`, `category: "Clásicos"`, `record: "4.820"` with the comment `// TODO: \`record\` es dato de catálogo de ejemplo; el récord real está en Supabase (lib/leaderboard.ts).`, `engine: "la-culebrita"`, `badge: NEW`, `difficulty: "Media"`, `players: "1 jugador"`, `duration: "3–10 min"`, `rating: 4.5`, `votes: "214"`, `plays: "8K"`, `popularity: 74`, `releasedAt: "2026-12-02"`, `tagline: "Come, crece y no te muerdas la cola."`, `taglineShort: "Come y crece."`, `description: "Una culebrita de neón con hambre de sobra. Cada fruta la alarga y, cada 10, sube el nivel y corre más; entonces aparece una fruta dorada que solo dura 5 segundos. Si chocas con la pared o con tu cola, se acabó; si llenas todo el tablero, ganas."`(controls are added in T017). Leave`popularGames`/`newReleases` unchanged
- [x] T016 [US1] Run `npx tsc --noEmit` and `npm run lint`, then quickstart Scenario 1 at 1440 px (start, turns, U-turn, accelerate, scoring, level 2 at the 10th fruit, golden fruit 5 s with blink, wall and self crash with the red flash, tail-cell move allowed, no text on the grid)

**Checkpoint**: La Culebrita is playable on desktop (demo copy still shown for controls).

---

## Phase 5: User Story 2 — The cabinet reflects the real game (Priority: P1)

**Goal**: HUD, pause, restart, fullscreen, no sound button and the game's own controls copy (spec US2, FR-009, FR-011, FR-013–FR-015).

**Independent Test**: quickstart Scenario 2 and Scenario 1.1.

- [x] T017 [US2] Add `controls` to the `la-culebrita` entry in `lib/data.ts` (research R12): `desktop: [{ keys: ["←", "↑", "↓", "→"], label: "Girar (o W A S D)" }, { keys: ["ESPACIO"], label: "Acelerar (mantener)" }, { keys: ["P"], label: "Pausa" }]` (exactly 3 rows), `hud: ["← ↑ ↓ → · WASD girar", "ESPACIO acelerar", "P pausa"]`, `touch: "Táctil: cruceta para girar, mantén A para acelerar."`, `tip: "Consejo: la fruta dorada dura 5 segundos; no te la juegues contra la pared."`, `pad: { vertical: true, b: false }`
- [x] T018 [US2] Run quickstart Scenario 2 at 1440 px and 390 px: HUD shows score and NIVEL only (no VIDAS, no LÍNEAS, no LN on mobile); P / Escape / "II Pausa" freeze steps, golden timer and the final moment; tab switch pauses and releases acceleration; no "♪ Sonido"; fullscreen keeps 4:3; "↻ Reiniciar" (also during the final moment) starts fresh without an end screen for the discarded game; detail page controls panel shows the 3 rows and the page stays within 1440 px. Fix issues in `lib/games/la-culebrita/engine.ts` or `lib/data.ts`

**Checkpoint**: The cabinet matches the game.

---

## Phase 6: User Story 3 — Scores, records and leaderboards (Priority: P1)

**Goal**: Saved scores and leaderboards for La Culebrita (spec US3, FR-018, FR-019).

**Independent Test**: quickstart Scenarios 3, 4 and 5.

- [x] T019 [US3] Create the migration with `npx supabase migration new la_culebrita_leaderboard` and put in `supabase/migrations/<timestamp>_la_culebrita_leaderboard.sql` only a Spanish comment with the derivation and the insert: `-- La Culebrita (feature 006): juego que se puede ganar; máximo exacto 26.650 = niveles 1–9 (4.500) + 207 frutas a nivel 10 (20.700) + 29 frutas doradas (1.450). Paso 10: cada fruta vale 10 × nivel y la dorada 50.` then `insert into public.leaderboard_games (slug, max_score, score_step) values ('la-culebrita', 26650, 10);`. Never edit an existing migration
- [x] T020 [US3] Apply locally: `npm run db:start` (Docker) → `npm run db:reset` → `npm run db:types`; keep `lib/supabase/database.types.ts` as generated (likely unchanged; never edit by hand). Check `select slug, max_score, score_step from leaderboard_games` lists `ladrillazo 1500 10`, `bloques-bravos 999999 1`, `la-culebrita 26650 10`. If Docker is unavailable, stop and report it: do not apply anything to the remote project
- [ ] T021 [US3] _(Scenario 4 passed on the local DB; Scenarios 3 and 5 pending: the dev server's `.env.local` points to the remote project)_ Run quickstart Scenarios 3, 4 and 5 against the local stack (record flow, GAME OVER, persistence across browsers, save error + "Reintentar", `submit_score` rejects 26660 / −10 / 25 and accepts 26650, detail and Rankings leaderboards, invariant `leaderboard_games` = engine games); review in code that a full board leads to `won: true` and the "¡VICTORIA!" screen (quickstart 3.5)

**Checkpoint**: Scores saved and shown everywhere.

---

## Phase 7: User Story 4 — Play on a phone (Priority: P2)

**Goal**: A full game with the touch pad only at 390 px (spec US4, FR-010).

**Independent Test**: quickstart Scenario 6.

- [x] T022 [US4] Run quickstart Scenario 6 at 390×844 with touch emulation: 4:3 grid and pad visible together without page scroll; pad shows ◀ ▲ ▼ ▶ and A, no B; A tap on "PRESS START" starts; taps turn (180° ignored, max 2 queued); holding A accelerates and releasing it or sliding the finger off stops; eat 10 fruits by touch; detail page touch sentence "Táctil: cruceta para girar, mantén A para acelerar."; no credit line. Fix issues in `components/game/GameScreen.tsx` (A hold wiring) or `lib/games/la-culebrita/engine.ts`

**Checkpoint**: Mobile playable.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T023 [P] Update `CLAUDE.md` → Architecture: the contract is now `specs/006-la-culebrita-integration/contracts/engine.md` (v2.1, supersedes 005's); describe La Culebrita as the third real engine (original design, drawn art, no assets, silent, max score 26 650 because it can be won, holds A to accelerate, 1-s final moment inside `playing`); mention that the A button follows `touch.a`
- [ ] T024 _(done: no asset requests, `snake-assets` removed, reduced motion, Spanish-only states seen; pending: `next start` instant navigation, backend-off run, CPU throttling)_ Run quickstart Scenario 7 (no requests under `/games/`, `snake-assets` gone, no loop/listener after "← Salir", resize keeps state, CPU throttling 6× never skips a cell, reduced motion: no blinking or flashing) and Scenario 8 (instant navigation with `npm run build && npx next start`, title fit at 390/1440 px, Spanish-only states, backend off)
- [x] T025 Run the quality gates `npm run lint && npx tsc --noEmit && npm run format:check && npm run build`; fix failures; confirm the build prerenders `/juegos/la-culebrita` and `/juegos/la-culebrita/jugar`
- [x] T026 Report the pending release step to the user (after PR review only): `npm run db:push -- --dry-run` (only `la_culebrita_leaderboard` pending) → `npm run db:push`. Do not run it, commit or push without the user asking

---

## Dependencies & Execution Order

- **Setup (T001–T002)** → **Foundational (T003–T005)** → **US5 check (T006)** → **US1 (T007–T016)**.
- **US2 (T017–T018)**, **US3 (T019–T021)** and **US4 (T022)** depend on US1 and are independent of
  each other (US3 needs Docker; US4 needs T003).
- **Polish (T023–T026)** after the stories it verifies; T023 can start any time after T014.
- Inside US1: T007 → T008 → T009 → T010 → T011 (same file, in order); T012 and T013 after T007/
  T008 exports exist; T014 after T013; T015 after T014 (type `EngineKey`).

### Parallel opportunities

- T001 ∥ T002.
- T012 ∥ T013 (both only need the exports of T007/T008).
- After US1: T017 (data.ts) ∥ T019 (migration) ∥ T023 (CLAUDE.md).

### Parallel example (after US1)

```text
T017 [US2] controls copy in lib/data.ts
T019 [US3] migration supabase/migrations/<ts>_la_culebrita_leaderboard.sql
T023 CLAUDE.md architecture update
```

## Implementation Strategy

1. **MVP**: Phases 1–4 (setup, A-button contract, US5 check, US1) → La Culebrita playable on
   desktop.
2. Add US2 (copy and cabinet check) → demo-ready.
3. Add US3 (migration + leaderboards) → the "real game with leaderboard" promise.
4. Add US4 (phone) → mobile-ready.
5. Polish: docs, edge cases, quality gates; `db:push` only after PR review.

## Integration checklist coverage (add-game)

| Checklist item             | Tasks                                                       |
| -------------------------- | ----------------------------------------------------------- |
| 0. Contract change (first) | T003, T004, T006                                            |
| 1. Engine                  | T007–T012                                                   |
| 2. Canvas wrapper          | T013                                                        |
| 3. Registry                | T014                                                        |
| 4. Catalog                 | T015, T017                                                  |
| 5. Assets                  | T001 (none; delete third-party folder)                      |
| 6. Leaderboard migration   | T019, T020                                                  |
| 7. Pages (003 rules)       | T024, T025                                                  |
| 8. Play screen             | T003, T018, T022                                            |
| 9. Docs                    | T023 (+ quickstart.md, contracts/engine.md already written) |

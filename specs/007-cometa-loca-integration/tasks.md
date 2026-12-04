---
description: "Task list for the Cometa Loca integration"
---

# Tasks: Cometa Loca Integration (original dodge-and-shoot game with leaderboard)

**Input**: Design documents from `specs/007-cometa-loca-integration/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/engine-entry.md](./contracts/engine-entry.md),
[quickstart.md](./quickstart.md)

**Tests**: Not requested (the project has no test suite). Each phase ends with the matching
manual scenario from [quickstart.md](./quickstart.md); the quality gates run in the last phase.

**Source of truth for gameplay**: there is no reference game. Rules come from spec.md (FR-001–
FR-017, edge cases) and research R1–R11. Patterns (loop, start-key guard, final moment, reduced
motion, `destroy()`) follow `lib/games/la-culebrita/engine.ts`.

**Organization**: No contract change (research R0): `GameScreen.tsx` and `EngineDef` stay as they
are. Pure rules first (foundational), then one phase per user story in priority order.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: User story from spec.md (US1–US7)

---

## Phase 1: Setup

- [x] T001 Confirm the branch is `007-cometa-loca-integration` with a clean tree apart from `specs/007-cometa-loca-integration/`; confirm `public/games/cometa-loca/` does not exist and must not be created (the game ships no assets, checklist item 5, spec FR-016)
- [x] T002 [P] Create the folder `lib/games/cometa-loca/` for the framework-free engine (no React or Next.js imports anywhere under `lib/games/`)

---

## Phase 2: Foundational — pure rules (blocks every story)

**Purpose**: Constants and pure functions the engine and the `max_score` derivation rely on.

- [x] T003 Create `lib/games/cometa-loca/rules.ts` (no imports from React/Next, no side effects, Spanish header comment with the `max_score` 17550 derivation from data-model.md §1): `CANVAS_WIDTH = 800`, `CANVAS_HEIGHT = 600`; `SIM_STEP_MS = 1000 / 120`, `MAX_DELTA = 100`; ship `SHIP_START = { x: 400, y: 540 }`, `SHIP_SPEED = 360`, `SHIP_RADIUS = 14`, bounds x ∈ [18, 782], y ∈ [20, 580]; shots `SHOT_SPEED = 720`, `FIRE_INTERVAL_MS = 160`, `MAX_SHOTS = 4`; `type AsteroidSize = "s" | "m" | "l"` with `ASTEROID_RADIUS = { s: 16, m: 24, l: 34 }`, `ASTEROID_HP = { s: 1, m: 2, l: 3 }`, `ASTEROID_POINTS = { s: 10, m: 20, l: 30 }`, `SHIP_HIT_FACTOR = 0.8`; scrap `SCRAP_POINTS = 10`, `SCRAP_PICKUP = 30`; shield `GAUGE_MAX = 5`, `SHIELD_MS = 2000`, `SHIELD_RADIUS = 40`, `SHIELD_FADE_MS = 500`; `START_LIVES = 3`, `RECOVERY_MS = 2000`, `BLINK_PERIOD_MS = 200`, `ENDING_MS = 1000`; waves `WAVES = 6`, `WAVE_MS = 30000`, `SPAWN_WINDOW_MS = 28000`, `WIN_LIFE_BONUS = 500`; functions `multiplier(chain) = Math.min(1 + Math.floor(chain / 2), 5)`, `asteroidCount(n) = 9 + 3 * n`, `scrapCount(n) = 4 + n`, `fallSpeed(n) = 120 + 30 * (n - 1)`, `waveBonus(n) = 100 * n`; `buildWave(n, random: () => number)` returning spawn events `{ at: number; kind: "asteroid" | "scrap"; size?: AsteroidSize }[]` sorted by `at` (research R5: sizes = `n + 3` of each, Fisher–Yates shuffled; window 28000 split in equal slots per kind, each spawn at `slotStart + random() * slot * 0.8`); colour constants mirroring the tokens (`INK "#0B0B1A"`, `LINE "#2A2347"`, `PINK "#FF2E88"`, `CYAN "#00E5FF"`, `VIOLET "#A59FC7"`, `GOLD "#FFD60A"`, `LIME "#39FF14"`, `DANGER "#FF3B3B"`, `WHITE "#FFFFFF"`) — no other hex colours (constitution II)

**Checkpoint**: Rules compile (`npx tsc --noEmit`); counts per wave sum to 117 asteroids (39 per size) and 45 scrap.

---

## Phase 3: User Story 1 — Play Cometa Loca for real (Priority: P1) 🎯 MVP

**Goal**: The ship moves, fires, breaks asteroids, collects scrap, uses the shield and loses lives in wave 1 (spec US1, FR-001–FR-008, FR-011–FR-013, FR-016).

**Independent Test**: quickstart Scenario 1 (steps 1–8, 10–11).

- [x] T004 [US1] Create `lib/games/cometa-loca/engine.ts` with `createCometaLocaEngine(canvas, events): EngineHandle` (types from `../engine`), following `lib/games/la-culebrita/engine.ts`: state from data-model.md §3 (ship `{ x, y, recoveryLeft, fireCooldown }`, `shots`, `asteroids` with `{ x, y, r, size, hp, vy, shape, angle, spin, cracks }`, `scrap` with `{ x, y, vy, angle }`, `gauge` 0–5, `shieldLeft`, `chain`, `score` 0…17550, `lives` 3→0, `wave` 1–6, `waveElapsed`, `schedule` + index, `ending: { won, left } | null`, `phase: "idle" | "playing" | "won" | "lost"`, `paused`, `ended`, `ready`, `destroyed`, `lastTime`, `accum`, `ignoreKeysBefore`, `lastStats`, held `keys: Set<string>` and `touchHeld: Set<EngineInput>`, a starfield created once in the factory); `emitStats()` sends `{ score, lives, level: wave }` only when one changed; `setPhase()`; `newSession()` resets everything (ship at `SHIP_START`, gauge 5, chain 0, lives 3, wave 1, `buildWave(1, Math.random)`, `ignoreKeysBefore = performance.now()`). rAF loop: first frame `onProgress(1, 1)` + `onReady()` (no assets); `dt = min(time − lastTime, MAX_DELTA)`; while playing and not paused, run fixed `SIM_STEP_MS` substeps from an accumulator (research R3); draw every frame
- [x] T005 [US1] In `lib/games/cometa-loca/engine.ts`, implement one substep in the order of research R4: ship velocity from held input (keyboard + touch; opposite directions cancel; diagonals × 1/√2), move and clamp; fire while held (cooldown ≤ 0 and `shots.length < MAX_SHOTS` → shot at the nose, cooldown `FIRE_INTERVAL_MS`); spawn the due schedule events for the current wave (x random in `[r + 4, 800 − r − 4]`, up to 6 tries avoiding objects within 80 px of the top; y = −r; vy = `fallSpeed(wave)`; asteroid shape = 9 vertices with radius factor 0.75–1, random spin 0.3–0.8 rad/s); move everything; shots vs asteroids (first overlap, shot removed, `hp − 1`, add a crack; at 0 → `score += ASTEROID_POINTS[size] * multiplier(chain)`); shield vs asteroids (break, no points); ship vs scrap (`score += SCRAP_POINTS * multiplier(chain)` with the chain before, then `chain++`, `gauge = min(gauge + 1, 5)`); ship vs asteroids only if `shieldLeft <= 0 && recoveryLeft <= 0` (distance < `SHIP_RADIUS + SHIP_HIT_FACTOR * r`: `lives − 1`, asteroid removed without points, `chain = 0`, `recoveryLeft = RECOVERY_MS`; at 0 lives → lost ending); cull (shots above top, asteroids below bottom: nothing; scrap below bottom: `chain = 0`); timers (shield, recovery, fire cooldown, wave — the wave step itself is T013). Ending: `ending = { won, left: ENDING_MS }`, world frozen, held input cleared; `update()` only counts it down and then `finish()`: `emitStats()`, `setPhase(won ? "won" : "lost")`, `onEnd({ score, won })` once (guard `ended`). `Math.random()` only inside the factory
- [x] T006 [US1] In `lib/games/cometa-loca/engine.ts`, implement input and the handle (research R6, R9, contracts/engine-entry.md): `isActive = phase === "playing" && !paused && !ending && !destroyed`; `keydown` on `window`: when active, `preventDefault()` for `ArrowUp/Down/Left/Right` and `Space`; ignore if `e.timeStamp <= ignoreKeysBefore`; arrows, `KeyW/KeyA/KeyS/KeyD` and `Space` add their code to `keys`; `KeyX` without `e.repeat` → `activateShield()` (only when `gauge === 5` and `shieldLeft <= 0`: `shieldLeft = SHIELD_MS`, `gauge = 0`); `keyup` removes the code always; `blur` clears `keys` and `touchHeld`. Handle: `start()` (ready and idle → `newSession()`, `setPhase("playing")`, `emitStats()`), `restart()` (any phase → same, discarding a pending ending without `onEnd`), `pause()` (`paused = true`, clear both held sets), `resume()` (`paused = false`, `lastTime = null`, `ignoreKeysBefore = performance.now()`), `press(input)` (`"b"` → `activateShield()` when active; others ignored), `hold(input, down)` (`down` adds to `touchHeld` only when active; release always removes), `setMuted()` and `retryAssets()` no-ops with Spanish comments, idempotent `destroy()` (cancel rAF, remove `keydown`, `keyup`, `blur`). No event after `destroy()`
- [x] T007 [US1] In `lib/games/cometa-loca/engine.ts`, implement `draw()` with no text (research R11, FR-012, FR-012a): fill `INK`; starfield (3 layers, 12 / 24 / 48 px/s, wrapping vertically); asteroids as rotated irregular polygons with translucent fill and glowing stroke in `CYAN` or `VIOLET` (chosen at spawn) plus one crack line per hit taken; scrap as a rotating gold piece with glow; lime shots; pink triangular ship with glow and a short static cyan flame, blinking every `BLINK_PERIOD_MS` while recovering; cyan shield ring (alpha fading over its last `SHIELD_FADE_MS`); multiplier as 5 dots top-left (lit `GOLD` count = `multiplier(chain)`, unlit `LINE`); gauge as 5 segments top-right (lit `CYAN`, glow when full); final moment: lost → red lines bursting out of the ship over 1 s (ship hidden), won → ship alternates `GOLD`/`PINK` every 100 ms. Reduced motion: `const motion = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null` in the factory, read `motion?.matches` in `draw()`: starfield static, no asteroid/scrap rotation, recovering ship at `globalAlpha 0.5`, lost → ship solid `DANGER`, won → ship solid `GOLD`. Reset `shadowBlur`/`globalAlpha` after each glow
- [x] T008 [P] [US1] Create `lib/games/cometa-loca/index.ts`: Spanish header comment pointing to `specs/006-la-culebrita-integration/contracts/engine.md` (v2.1) and `specs/007-cometa-loca-integration/contracts/engine-entry.md`; `export type { EngineEvents, EngineHandle, EngineInput, EnginePhase, EngineStats } from "../engine"`; `export { CANVAS_HEIGHT, CANVAS_WIDTH } from "./rules"`; `export { createCometaLocaEngine } from "./engine"`
- [x] T009 [P] [US1] Create `components/game/CometaLocaCanvas.tsx` copying `components/game/LaCulebritaCanvas.tsx` (refs for `events`/`onHandle`, engine created once in an effect, `destroy()` + `onHandle(null)` in cleanup) with `createCometaLocaEngine`, `width={CANVAS_WIDTH}` (800), `height={CANVAS_HEIGHT}` (600), `aria-label="Juego Cometa Loca"`, `className="block size-full bg-black object-contain"` (no `pixelated`: vector art), Spanish doc comment "Monta el motor de Cometa Loca en un canvas de 800×600 escalado por CSS."
- [x] T010 [US1] Add `"cometa-loca"` to `EngineKey` in `lib/games/engine.ts` and register it in `components/game/engines.ts` exactly as contracts/engine-entry.md: `Canvas: dynamic(() => import("./CometaLocaCanvas"), { ssr: false })`, no `credit`, `mobileAspect: "4/3"`, `stats: ["lives", "level"]`, `sound: false`, `touch: { up: "hold", down: "hold", left: "hold", right: "hold", a: "hold", b: "press" }`, `aLabel: "A · disparar"`, no `Notice` (checklist item 3)
- [x] T011 [US1] In `lib/data.ts`, add `engine: "cometa-loca"` to the existing `cometa-loca` entry (checklist item 4; `acceptsScores` switches its leaderboards on). Leave every other field for US3/US6
- [x] T012 [US1] Run `npx tsc --noEmit` and `npm run lint`, then quickstart Scenario 1 steps 1–8 and 10–11 at 1440 px (start without a shot, 8-way move and clamp, auto-fire cadence and 4-shot cap, 1/2/3 hits with cracks and points, scrap chain and dots, shield only when full, hit + recovery, last life → red burst → end screen, no text)

**Checkpoint**: Cometa Loca is playable on desktop through wave 1 (demo controls copy still shown).

---

## Phase 4: User Story 2 — Six waves and a win (Priority: P1)

**Goal**: Wave progression, bonuses and the win (spec US2, FR-009, FR-010).

**Independent Test**: quickstart Scenario 1.9 and Scenario 3.5.

- [x] T013 [US2] In `lib/games/cometa-loca/engine.ts`, implement the wave timer as the last step of each substep (research R4–R5): `waveElapsed += step`; no spawns after `SPAWN_WINDOW_MS`; at `WAVE_MS` → `score += waveBonus(wave)`; if `wave < WAVES` → `wave++`, `waveElapsed −= WAVE_MS`, `schedule = buildWave(wave, Math.random)` (objects on screen keep their own `vy`); if `wave === WAVES` → `score += WIN_LIFE_BONUS * lives` and start the won ending. A fatal hit earlier in the same substep wins over the victory (lost, no bonus)
- [x] T014 [US2] Verify quickstart Scenario 1.9 (NIVEL 2 and +100 at 30 s, faster new objects, quiet last 2 s) and Scenario 3.5 (survive six waves, or confirm by code review that wave 6 adds 600 + 500 × lives, flashes gold and reports `won: true`); check a whole run lasts 3 min of play (SC-009)

**Checkpoint**: Full game loop with win and loss.

---

## Phase 5: User Story 3 — The cabinet reflects the real game (Priority: P1)

**Goal**: HUD, pause, restart, fullscreen, no sound button and the game's own controls copy (spec US3, FR-013–FR-017, FR-019).

**Independent Test**: quickstart Scenario 2 and Scenario 1.1.

- [x] T015 [US3] Add `controls` to the `cometa-loca` entry in `lib/data.ts` exactly as data-model.md §2: `desktop: [{ keys: ["←", "↑", "↓", "→"], label: "Mover la nave (o W A S D)" }, { keys: ["ESPACIO"], label: "Disparar (mantener)" }, { keys: ["X", "P"], label: "Escudo · Pausa" }]` (exactly 3 rows), `hud: ["← ↑ ↓ → · WASD mover", "ESPACIO disparar", "X escudo · P pausa"]`, `touch: "Táctil: cruceta para mover, mantén A para disparar, B escudo."`, `tip: "Consejo: el escudo (X) se recarga recogiendo chatarra."`, `pad: { vertical: true, b: true }` (matches the registry `touch`; only used by demo mode)
- [x] T016 [US3] Run quickstart Scenario 2 at 1440 px and 390 px: HUD shows score, VIDAS and NIVEL (hearts and LV on mobile; no LÍNEAS); P / Escape / "II Pausa" freeze movement, shield, recovery and wave timers and the final moment; tab switch pauses and releases held input; no "♪ Sonido"; fullscreen keeps 4:3; "↻ Reiniciar" (also during the final moment) starts fresh; detail page controls panel shows the 3 rows within 1440 px. Confirm `git diff main -- components/game/GameScreen.tsx` is empty (checklist item 8: no play-screen change). Fix issues in `lib/games/cometa-loca/engine.ts` or `lib/data.ts`

**Checkpoint**: The cabinet matches the game.

---

## Phase 6: User Story 4 — Scores, records and leaderboards (Priority: P1)

**Goal**: Saved scores and leaderboards for Cometa Loca (spec US4, FR-021, FR-022).

**Independent Test**: quickstart Scenarios 3, 4 and 5.

- [x] T017 [US4] Create the migration with `npx supabase migration new cometa_loca_leaderboard` and put in `supabase/migrations/<timestamp>_cometa_loca_leaderboard.sql` only the Spanish comment and insert from data-model.md §1: `insert into public.leaderboard_games (slug, max_score, score_step) values ('cometa-loca', 17550, 10);` (checklist item 6). Never edit an existing migration
- [x] T018 [US4] Apply locally: `npm run db:start` (Docker) → `npm run db:reset` → `npm run db:types`; keep `lib/supabase/database.types.ts` as generated (likely unchanged; never edit by hand). Check `select slug, max_score, score_step from leaderboard_games` lists `ladrillazo 1500 10`, `bloques-bravos 999999 1`, `la-culebrita 26650 10`, `cometa-loca 17550 10`. If Docker is unavailable, stop and report it: do not apply anything to the remote project
- [x] T019 [US4] Run quickstart Scenarios 3 (1–4), 4 and 5 against the local stack: record flow and GAME OVER, persistence across browsers, save error + "Reintentar", `submit_score` rejects 17560 / −10 / 25 and accepts 17550, detail and Rankings leaderboards with the empty state, invariant `leaderboard_games` = engine games (4 rows)

**Checkpoint**: Scores saved and shown everywhere.

---

## Phase 7: User Story 5 — Play on a phone (Priority: P2)

**Goal**: A full wave with the touch pad only at 390 px (spec US5, FR-014).

**Independent Test**: quickstart Scenario 6.

- [x] T020 [US5] Run quickstart Scenario 6 at 390×844 with touch emulation: 4:3 field and pad visible together without page scroll; pad shows ◀ ▲ ▼ ▶, A and B; A tap on "PRESS START" starts; holding the d-pad moves and releasing or sliding off stops; holding A fires; tapping B with a full gauge shields; finish wave 1 by touch; detail touch sentence "Táctil: cruceta para mover, mantén A para disparar, B escudo."; no credit line. Fix issues in `lib/games/cometa-loca/engine.ts` (`hold`/`press`) — not in `GameScreen.tsx`

**Checkpoint**: Mobile playable.

---

## Phase 8: User Story 6 — Catalog and home content stay coherent (Priority: P2)

**Goal**: Sample numbers that are possible scores and the new description (spec US6, FR-018, FR-020).

**Independent Test**: quickstart Scenario 8.5.

- [x] T021 [US6] In the `cometa-loca` entry of `lib/data.ts`: `record: "12.480"` with the comment `// TODO: \`record\` es dato de catálogo de ejemplo; el récord real está en Supabase (lib/leaderboard.ts).`and`description: "Un cometa se partió en mil pedazos y todos vienen hacia tu nave. Cada ola acelera el ritmo; cada fragmento de chatarra recogido sube el multiplicador y carga el escudo. Pierdes una vida por impacto: tienes tres. Aguanta seis olas y ganas."`; keep name, slug, category, badge `HOT`, difficulty, players, duration, rating, votes, plays, popularity, dates, `tagline`and`taglineShort` unchanged
- [x] T022 [US6] In `top5` of `lib/data.ts`, move the `kaiser_88` · "Cometa Loca" row to the 5th place with `score: "15.880"` (≤ 17550, multiple of 10); the order becomes luzbel.exe 742.110, moxie 456.900, zeppo_77 312.000, nia.pix 204.880, kaiser_88 15.880
- [x] T023 [US6] In `achievements` of `lib/data.ts`, change "Leyenda" to `desc: "Supera 15.000 pts"`; the other three achievements unchanged
- [x] T024 [US6] Run quickstart Scenario 8.5: home featured "Récord global" 12.480 and the new description (desktop and mobile); "Top 5" order as T022; detail achievements "Leyenda · Supera 15.000 pts"; catalog card unchanged

**Checkpoint**: Sample content consistent with the real game.

---

## Phase 9: User Story 7 — The other games keep working (Priority: P1)

**Goal**: No regression in Ladrillazo, Bloques Bravos, La Culebrita or the demo games (spec US7, FR-023, SC-002).

**Independent Test**: quickstart Scenario 8.6 and Scenario 5.3.

- [x] T025 [US7] Run quickstart Scenario 8.6 at 1440 px and 390 px (Ladrillazo, Bloques Bravos, La Culebrita: start, play, pause, restart, touch pad) and a remaining demo game (e.g. `/juegos/galaxia-chicle/jugar`); confirm `git diff main --stat` touches only the files listed in plan.md "Source Code"

**Checkpoint**: Existing games unchanged.

---

## Phase 10: Polish & Cross-Cutting Concerns

- [x] T026 [P] Update `CLAUDE.md` → Architecture (checklist item 9): Cometa Loca is the fourth real engine and the first Shooter (original design, drawn neon art, no assets, silent; d-pad and A held to move and fire, B tapped for the scrap-charged shield; six 30-s waves, can be won; `max_score` 17.550 is an exact upper bound from fixed wave counts); the contract reference stays `specs/006-la-culebrita-integration/contracts/engine.md` (v2.1), with this feature's entry in `specs/007-cometa-loca-integration/contracts/engine-entry.md`
- [ ] T027 _(done: no requests under `/games/`, `next build` prerenders both pages, Spanish-only states seen; pending: `next start` instant navigation, CPU throttling 6×, reduced-motion visual check, backend-off run, title fit at 390 px)_ Run quickstart Scenario 7 (no requests under `/games/`, no loop/listener after "← Salir", resize keeps state, CPU throttling 6× no tunnelling, reduced motion, last life at the end of wave 6 → lost by code review) and Scenario 8.1–8.4 (instant navigation with `npm run build && npx next start`; `app/juegos/[slug]/` unchanged and title fit at 390/1440 px — checklist item 7; Spanish-only states; backend off)
- [x] T028 Run the quality gates `npm run lint && npx tsc --noEmit && npm run format:check && npm run build`; fix failures; confirm the build prerenders `/juegos/cometa-loca` and `/juegos/cometa-loca/jugar`
- [x] T029 Report the pending release step to the user (after PR review only): `npm run db:push -- --dry-run` (only `cometa_loca_leaderboard` pending) → `npm run db:push`. Do not run it, commit or push without the user asking

---

## Dependencies & Execution Order

- **Setup (T001–T002)** → **Foundational (T003)** → **US1 (T004–T012)**.
- **US2 (T013–T014)** depends on US1 (same engine file). **US3 (T015–T016)**, **US4 (T017–T019)**,
  **US5 (T020)** and **US6 (T021–T024)** depend on US1 and are independent of each other, except
  that T015 and T021–T023 edit `lib/data.ts` (do them one after another). US4 needs Docker.
- **US7 (T025)** after every change to shared files (T010, T011, T015, T021–T023).
- **Polish (T026–T029)** last; T026 can start any time after T010.
- Inside US1: T004 → T005 → T006 → T007 (same file, in order); T008 and T009 after T003/T004
  exports exist; T010 after T009; T011 after T010 (type `EngineKey`).

### Parallel opportunities

- T001 ∥ T002.
- T008 ∥ T009.
- After US1: T013 (engine) ∥ T017 (migration) ∥ T026 (CLAUDE.md) ∥ T015 (data.ts).

### Parallel example (after US1)

```text
T013 [US2] wave timer in lib/games/cometa-loca/engine.ts
T017 [US4] migration supabase/migrations/<ts>_cometa_loca_leaderboard.sql
T026 CLAUDE.md architecture update
```

## Implementation Strategy

1. **MVP**: Phases 1–3 (setup, rules, US1) → Cometa Loca playable on desktop through wave 1.
2. Add US2 (waves and win) → the complete 3-minute game.
3. Add US3 (copy and cabinet check) → demo-ready.
4. Add US4 (migration + leaderboards) → the "real game with leaderboard" promise.
5. Add US5 (phone) and US6 (sample content), then US7 regression check.
6. Polish: docs, edge cases, quality gates; `db:push` only after PR review.

## Integration checklist coverage (add-game)

| Checklist item           | Tasks                                                  |
| ------------------------ | ------------------------------------------------------ |
| Contract fit             | None to change (research R0); verified in T016, T025   |
| 1. Engine                | T003–T008, T013                                        |
| 2. Canvas wrapper        | T009                                                   |
| 3. Registry              | T010                                                   |
| 4. Catalog               | T011, T015, T021–T023                                  |
| 5. Assets                | T001 (none), T027 (no requests under `/games/`)        |
| 6. Leaderboard migration | T017, T018                                             |
| 7. Pages (003 rules)     | T027, T028                                             |
| 8. Play screen           | T016 (no diff), T020, T025                             |
| 9. Docs                  | T026 (+ quickstart.md, contracts/engine-entry.md done) |

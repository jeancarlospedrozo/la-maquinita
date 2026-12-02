# Research: Bloques Bravos Integration

**Feature**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

Inputs: `references/tetris/` (read in full: `game.js`, `index.html`, `style.css`, `README.md`,
`CLAUDE.md`), the current engine seam (`components/game/engines.ts`,
`components/game/GameScreen.tsx`, `components/game/LadrillazoCanvas.tsx`,
`lib/games/ladrillazo/`), `specs/002-arkanoid-integration/contracts/engine.md` and
`.claude/skills/add-game/references/engine-contract-fit.md`.

## Contract fit (add-game phase 4)

| #   | Question                                            | Bloques Bravos                                            | Fits |
| --- | --------------------------------------------------- | --------------------------------------------------------- | ---- |
| 1   | Touch = held horizontal direction + one button?     | ◀ ▶ held, ▲ tap rotate, ▼ held soft drop, A tap hard drop | no   |
| 2   | Phases idle/serving/playing/levelComplete/won/lost? | only `idle → playing → lost`; never `won`                 | no   |
| 3   | HUD = score, lives, level?                          | score, lines, level; no lives                             | no   |
| 4   | 4:3 screen?                                         | 4:3 desktop, 3:4 mobile (clarification Q1)                | no   |
| 5   | Only `onError("sprites")`, sounds never error?      | no assets at all; `onError` never fires                   | yes  |
| 6   | Notices = launch + level complete?                  | none                                                      | no   |

Plus one new dimension: the game is silent and the cabinet hides "Sonido" (clarification Q2).
The generalization below touches exactly rows 1, 2 (via notices), 3, 4, 6 and sound.

## R1 — Shared engine types

- **Decision**: Move the contract types to a new framework-free module `lib/games/engine.ts`:
  `EngineKey`, `EngineInput`, `EnginePhase`, `EngineStats`, `EngineEvents`, `EngineHandle`.
  `lib/games/ladrillazo/index.ts` re-exports them (no redeclaration). `lib/data.ts` imports the
  `EngineKey` type from there, so `Game.engine` and the registry keys cannot drift.
- **Rationale**: Two engines now implement the same contract; types belong to neither. A type
  import from a framework-free module is safe for the server-side `lib/data.ts`.
- **Alternatives**: keep types in Ladrillazo and import them from Bloques Bravos (wrong
  ownership); declare `EngineKey` in `components/game/engines.ts` (`"use client"` file imported
  by server data module, confusing even if type-only).

## R2 — Named inputs replace `action()` / `setDirection()`

- **Decision**: `EngineHandle` drops `action()` and `setDirection(d)` and gains
  `press(input: EngineInput)` and `hold(input: EngineInput, down: boolean)`, with
  `EngineInput = "left" | "right" | "up" | "down" | "a" | "b"`.
  - Ladrillazo: `press("a")` = old `action()`; `hold("left"|"right", down)` keeps two booleans
    and sets `touchDirection = right − left`, which reproduces the old `setDirection(-1|0|1)`
    exactly for one finger and is well-defined for two. Other inputs are ignored.
  - Bloques Bravos: `hold("left"|"right"|"down")`, `press("up")` (rotate), `press("a")` (hard
    drop).
  - The Ladrillazo level-complete notice calls `press("a")` (was `action()`).
- **Rationale**: Every input the pad can send has a name; each engine handles the ones it uses.
- **Alternatives**: keep `action`/`setDirection` and add more ad-hoc methods (`rotate()`,
  `softDrop()`): grows the shared handle with game-specific verbs.

## R3 — Registry entry per engine

- **Decision**: `components/game/engines.ts` entries become:
  `{ Canvas, credit?, mobileAspect, stats, sound, touch, aLabel, Notice? }`
  (full shape in [contracts/engine.md](./contracts/engine.md)).
  - `mobileAspect: "4/3" | "3/4"`. Desktop is always 4:3 (the design's cabinet).
  - `stats: ("lives" | "lines" | "level")[]`: the HUD boxes after the score, in order. Declared
    statically so the HUD layout is right before the first `onStats`.
  - `sound: boolean`: `false` hides both "Sonido" buttons (mobile top bar and desktop row).
  - `touch: Partial<Record<EngineInput, "hold" | "press">>`: which pad buttons are shown and how
    they send input. Ladrillazo: `{ left: "hold", right: "hold", a: "press" }`. Bloques Bravos:
    `{ left: "hold", right: "hold", up: "press", down: "hold", a: "press" }`.
  - `aLabel`: ARIA label of the A button ("A · lanzar", "A · caída instantánea").
  - `Notice?`: per-engine overlay component for in-game notices (see R5).
- **Rationale**: Only what the fit test failed is generalized; the registry is the single place
  that knows each engine's shape.
- **Alternatives**: put these fields in `lib/data.ts` (`Game`): mixes catalog content with
  client UI wiring, and `Notice` is a client component.
- **Demo games**: keep `controls.pad` (`vertical`, `b`) for their pad, the 3:4 mobile
  placeholder and stats `lives` + `level`. For engine games `controls.pad` is still filled
  consistently with `touch` (it is a required field), but the pad renders from `touch`.

## R4 — Screen shape classes (Tailwind literals)

- **Decision**: A constant map in `GameScreen.tsx` from `mobileAspect` to full class strings
  (Tailwind can only see literal classes):
  - `"4/3"` (Ladrillazo, unchanged): `aspect-[4/3] [:fullscreen_&]:w-[min(100%,calc((100dvh-15rem)*4/3))]`
  - `"3/4"` (Bloques Bravos): `aspect-[3/4] [:fullscreen_&]:w-[min(100%,calc((100dvh-15rem)*3/4))] lg:[:fullscreen_&]:w-[min(100%,calc((100dvh-15rem)*4/3))]`
  - Both keep `bg-black [:fullscreen_&]:mx-auto` and the existing `lg:aspect-[4/3]`.
- **Fit check**: mobile 390×844 → slot inner width 390 − 24 (margin) − 12 (border) = 354 px,
  3:4 → 472 px tall. Top bar 44 + HUD ≈ 40 + margins 16 + border 12 + slot 472 + touch pad
  ≈ 200 (24 + 144 + 32) ≈ 784 px ≤ 844 (SC-006). Desktop 1440: centre column 800 px → slot
  inner ≈ 720×540; the 3:4 canvas is contained at 405×540.

## R5 — In-game notices per engine

- **Decision**: Move today's `EngineNotice` (serving / level complete texts) out of
  `GameScreen.tsx` into `components/game/LadrillazoNotice.tsx`, unchanged, with props
  `{ phase, stats, onPress }`. `GameScreen` renders `engines[engine].Notice` (if any) while
  `state === "playing"`. Bloques Bravos has no `Notice`.
- **Rationale**: `GameScreen` stops hard-coding Ladrillazo copy; Ladrillazo looks identical.

## R6 — Stats in the HUD

- **Decision**: `EngineStats = { score: number; lives?: number; level?: number; lines?: number }`.
  `GameScreen` keeps one `stats` state for engine games. HUD order: score, then the registry's
  `stats` list:
  - desktop left column: "PUNTUACIÓN", then "VIDAS" (hearts) / "LÍNEAS" (pixel number, 3 digits)
    / "NIVEL" (2 digits) boxes;
  - mobile HUD row: score, then hearts / `LN 012` / `LV 01`.
  - Demo games: `["lives", "level"]` → identical to today.
- Score display: `fmtHud` pads to 6 digits with dot separators → 999.999 fits (FR-010).

## R7 — Sound button

- **Decision**: With `engine && !engines[engine].sound`, `GameScreen` omits the mobile ♪ button
  and the desktop "♪ Sonido" `CtrlButton`. `setMuted` stays in the handle (no-op for Bloques
  Bravos) so the contract is uniform.

## R8 — Bloques Bravos engine port

- **Decision**: `lib/games/bloques-bravos/` with `pieces.ts` (COLS, ROWS, BLOCK, PIECES, COLORS,
  LINE_SCORES, rotation, collision — pure functions), `engine.ts` (factory, loop, input,
  drawing) and `index.ts` (re-exports types, exports `createBloquesBravosEngine`). No globals,
  no listeners or rAF at import time.
- **Kept exactly from the source**: 10×20 board, BLOCK 30, the 8 piece matrices (incl. the
  tuerca), uniform random type (`1 + floor(random × 8)`), spawn x = `floor(COLS/2) −
floor(width/2)`, y = 0; `rotateCW` (transpose + reverse); kicks `[0, −1, 1, −2, 2]`;
  `collide`; merge; bottom-up line clear; `LINE_SCORES × level` with the level **before** the
  update; level = `floor(lines / 10) + 1`; `dropInterval = max(100, 1000 − (level − 1) × 90)`;
  `dropAccum` reset to 0 on each gravity step; soft drop +1 (locks if blocked); hard drop
  +2 × rows; ghost at alpha 0.2; game over when the spawned piece collides.
- **Changed on purpose**:
  - Score capped: `score = min(999999, score + points)` everywhere points are added (FR-010).
  - No text, no DOM HUD/overlay, no theme toggle (T), no own P handling.
  - Rotate (↑/X) and hard drop (Space) ignore `e.repeat`: a held key rotates or drops once. The
    source rotates repeatedly on key repeat, which reads as a bug at 30 rotations/s. ← → ↓ keep
    OS key repeat as in the source.
  - Frame delta clamped to 100 ms and `lastTime` reset on resume, so pauses and tab switches are
    never simulated.
- **Phases**: `idle` (after load, empty board, nothing falls) → `playing` (`start()`/`restart()`)
  → `lost`. `onEnd({ score, won: false })` once per session. `onStats({ score, lines, level })`
  after start/restart and on change only.
- **Loading**: no assets. On the first animation frame the factory emits `onProgress(1, 1)` then
  `onReady()` (after `onHandle` has stored the handle). `onError` never fires; `retryAssets()` and
  `setMuted()` are no-ops.
- **Start-key guard**: as Ladrillazo, `start()`/`restart()` record `ignoreKeysBefore =
performance.now()`; any game keydown with `timeStamp ≤ ignoreKeysBefore` is ignored, so the
  Space/Enter that starts the game never hard-drops.
- **Input ownership**: window `keydown`/`keyup` handled only while started, not paused and in
  `playing`; `preventDefault()` for arrows and Space then. `blur` and `pause()` clear held
  inputs. P, Escape, Enter/Space on "PRESS START" and `visibilitychange` stay in `GameScreen`.

## R9 — Touch auto-repeat (deferred from the spec)

- **Decision**: The engine owns repeat for `hold()` inputs, measured in game time (frozen while
  paused): ◀ ▶ move once on press, then every 50 ms after a 170 ms delay; ▼ soft-drops once on
  press, then every 50 ms. Releasing, `blur`, `pause()` and `restart()` stop it.
- **Rationale**: 170/50 ms is close to common OS key-repeat defaults, so touch feels like the
  keyboard version. Engine-side timing keeps React out of the loop.
- **Pad wiring**: `TouchControls` sends `hold(input, true)` on `pointerdown` (after `releasePointerCapture`, because touch pointers are captured implicitly and `pointerleave` would otherwise wait for the finger to lift) and `hold(input,
false)` on `pointerup`, `pointercancel` and `pointerleave` (finger slides off → stops, spec
  edge case); `press` buttons use `onClick`. Held buttons get `touch-none select-none`. On
  "PRESS START", A still starts the game.

## R10 — Drawing and layout inside the canvas

- **Decision**: Logical canvas 450×600 (3:4): board 300×600 at x 0–300 (10×20 cells of 30 px),
  side column x 300–450 with the next-piece preview: a 120×120 box (4×4 cells of 30 px) centred
  horizontally at the top (y 15), piece centred as in the source's `drawNext`. No label (no text).
  The board plus its column are centred together in the screen; on mobile they fill the 3:4
  slot exactly, on desktop they are pillar-boxed in the 4:3 screen.
- **Colours from portal tokens**: background `ink` #0B0B1A, side column `deep` #06060F, grid
  `line` #2A2347 (0.5 px), board edge `line`. Pieces: I `cyan` #00E5FF, O `gold` #FFD60A,
  T `pink` #FF2E88, S `lime` #39FF14, Z `danger` #FF3B3B, J #4D7CFF, L #FF9F1C, tuerca `muted`
  #A59FC7 with the source's dark centre dot. Highlight strip and inset as in the source.
- **Canvas element**: `block size-full bg-black object-contain` (no `pixelated`: drawn shapes),
  `aria-label="Juego Bloques Bravos"`.

## R11 — Catalog entry and copy

- **Decision** (`lib/data.ts`, entry `bloques-bravos`): add `engine: "bloques-bravos"` and
  `controls`:
  - `desktop`: `["←","→","↓"]` "Mover · bajar rápido"; `["↑","X","P"]` "Rotar · Pausa";
    `["ESPACIO"]` "Caída instantánea". (Adjusted during implementation: `["ESPACIO","P"]` made
    the key column 168 px wide, the labels wrapped to 3 lines and the detail page grew 26 px past
    1440 px. Same pattern as `defaultControls`' `["X","P"]` "Escudo · Pausa".)
  - `hud`: "← → mover · ↓ bajar", "↑ X rotar", "ESPACIO caer · P pausa".
  - `touch`: "Táctil: ◀ ▶ mover, ▲ rotar, ▼ bajar, A caída instantánea."
  - `tip`: "Consejo: el hueco de la tuerca no se rellena; colócala donde no tape una línea."
  - `pad`: `{ vertical: true, b: false }`.
  - `description`: "Ocho piezas caen sin parar, y una es la tuerca: un anillo con un hueco que no
    se rellena. Completa líneas para limpiarlas; cada 10 líneas sube el nivel y todo cae más
    rápido." Name, slug, tagline, visuals unchanged.
  - Sample `record` "456.900" and the home `top5` row (456.900) are ≤ 999.999 and step 1: kept,
    with the `TODO` comment that the real record lives in Supabase (FR-018).

## R12 — Leaderboard migration

- **Decision**: `npx supabase migration new bloques_bravos_leaderboard` containing only the
  `insert into public.leaderboard_games` row (`'bloques-bravos', 999999, 1`) with the cap
  reasoning as a comment. No change to `scores`, RPC functions or `lib/leaderboard.ts`. Then
  `npm run db:reset` → `npm run db:types` (commit the regenerated file even if unchanged).
- **Ties at 999.999**: ordering of equal scores is whatever `get_leaderboard` already does; not
  changed (spec Assumptions).

## R13 — Next.js docs check

- No new Next.js API. `next/dynamic` with `ssr: false` is reused as for Ladrillazo (lazy-loading
  guide in `node_modules/next/dist/docs/`); pages and `generateStaticParams` are untouched.

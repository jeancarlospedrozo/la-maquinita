# Research: Salto Pixel Integration

**Feature**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

There is no source game: every decision below is a design choice for an original game, checked
against the current code (`lib/games/engine.ts`, `components/game/engines.ts`,
`components/game/GameScreen.tsx`) and the worked examples `lib/games/cometa-loca/` and
`lib/games/bloques-bravos/` (the other 450×600, 3:4 engine).

## R0 — Contract fit (v2.2 = 006 `contracts/engine.md` v2.1 + 008 `contracts/skins.md`)

| #   | Question (`.claude/skills/add-game/references/engine-contract-fit.md`) | Answer | Evidence in code                                                                                       |
| --- | ---------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| 1   | Inputs are `EngineInput`, held or pressed, in the `touch` map?         | yes    | `left`/`right` `"hold"`, `a` `"press"`: same map as Ladrillazo                                         |
| 2   | B fits the fixed "B · escudo" label?                                   | n/a    | B is not used; `touch.b` absent, so the pad hides B                                                    |
| 3   | Phases map to `EnginePhase`; final moment inside `playing`?            | yes    | `idle → playing → won \| lost`, 1-s final moment as La Culebrita and Cometa Loca                       |
| 4   | Stats ⊆ `lives`, `lines`, `level`?                                     | yes    | `["lives", "level"]` like Ladrillazo and Cometa Loca; `MAX_LIVES` in `GameScreen` is 3                 |
| 5   | Mobile aspect `4/3` or `3/4`?                                          | yes    | 450×600 → `"3/4"` (`SCREEN_CLASSES["3/4"]`); desktop 4:3 slot with `object-contain`, as Bloques Bravos |
| 6   | Only `onError("sprites")` or no assets?                                | yes    | no assets: `onError` never fires                                                                       |
| 7   | Notices fit an optional `Notice`, or none needed?                      | yes    | none (stage = NIVEL; stage borders are drawn lines)                                                    |
| 8   | Palettes in `skins.ts` with `clasico`/`neon`/`retro`, `setSkin`?       | yes    | drawn shapes only; every colour from `SKINS` (R12)                                                     |

- **Decision**: fits contract v2.2 as it is. No change to `GameScreen.tsx`, `EngineDef` or the
  contract docs; only `EngineKey` gains `"salto-pixel"` (routine for every new engine). The
  registry entry and inputs are recorded in [contracts/engine-entry.md](./contracts/engine-entry.md).
- **Doc drift noted (not fixed here unless trivial)**: `engine-contract-fit.md` row 2 still says
  "no engine uses B yet" (Cometa Loca does) and talks of "three engines"; 006 `engine.md` lists
  `EngineKey` without `cometa-loca`. The plan updates the add-game reference rows (docs task) so
  the next run is not misled; the 006 contract stays as the historical v2.1 text.

## R1 — Module layout and originality

- **Decision**: `lib/games/salto-pixel/` with
  - `rules.ts`: constants (field, physics, sizes, per-stage counts and parameters) and pure
    functions (`buildStage(n, baseAltitude, random)`, `stageBonus(n)`, `livesBonus(lives)`,
    `MAX_SCORE` check helper);
  - `skins.ts`: `Palette` and `SKINS` (R12);
  - `engine.ts`: `createSaltoPixelEngine(canvas, events, options?)` (state, fixed-step loop, input,
    collisions, camera, drawing);
  - `index.ts`: re-exports the factory, `CANVAS_WIDTH`/`CANVAS_HEIGHT` and the shared types.
- `components/game/SaltoPixelCanvas.tsx` copies `CometaLocaCanvas.tsx` (refs for events and skin,
  engine created once, `setSkin` effect, `destroy()` + `onHandle(null)` in cleanup), 450×600,
  `aria-label="Juego Salto Pixel"`, **without** `[image-rendering:pixelated]` (crisp vector
  shapes; the "pixel" look comes from square shapes, not upscaling).
- **Originality**: genre mechanics only (automatic bounce, one-way platforms, fragile/spring/moving
  kinds, edge wrap). Own theme (a lost pixel climbing back to its screen), own goal (a drawn
  monitor), own extra jump, five stages with fixed counts, own neon look. No squared-paper
  background, no doodled creature, no enemies or shooting, no monsters/holes/propellers.

## R2 — Coordinates and sizes (450×600 logical field)

- World altitude `h` grows upward (0 = ground). The camera stores `camBottom` (altitude of the
  view's bottom edge); screen `y = 600 − (h − camBottom)`. `camBottom` only increases.
- Horizontal: `x ∈ [0, 450)`, the pixel wraps (`x = (x + 450) % 450`); platforms never wrap.

| Thing              | Size (w × h)                                             | Notes                                                                 |
| ------------------ | -------------------------------------------------------- | --------------------------------------------------------------------- |
| Pixel              | 24 × 24                                                  | rounded 3-px corners, two eyes looking toward its horizontal velocity |
| Platform (stage n) | (76 − 4n) × 12 → 72 / 68 / 64 / 60 / 56                  | narrower each stage                                                   |
| Starting platform  | 160 × 12, centred, top at h = 60                         | extra (not one of the 200), never scores                              |
| Rescue platform    | 120 × 12, centred, top at `camBottom + 70`               | extra, never scores, blinks, lives 2 000 ms of play                   |
| Spring             | platform + 16 × 10 coil centred on top                   | the whole platform acts as the spring                                 |
| Coin               | r 8 (circle), pickup distance < 20 from the pixel centre |                                                                       |
| Goal screen        | 128 × 88 monitor, centred                                | bottom 90 above stage 5's last platform top                           |
| Stage border       | 1-px dashed line across the field                        | at each stage top (stages 1–4)                                        |

## R3 — Physics (logical px, seconds)

| Constant                | Value                                         | Result                                           |
| ----------------------- | --------------------------------------------- | ------------------------------------------------ |
| Gravity `G`             | 1 500 px/s²                                   |                                                  |
| Bounce speed `V_JUMP`   | 670 px/s (≈ √(2 · 1500 · 150))                | normal apex ≈ 150 px; flight up+down ≈ 0.89 s    |
| Spring speed `V_SPRING` | 950 px/s (≈ √(2 · 1500 · 300))                | apex ≈ 300 px                                    |
| Extra jump              | `vy = V_JUMP` (set, not added)                | once per flight; reset on any landing            |
| Max fall speed          | 900 px/s                                      |                                                  |
| Horizontal speed        | 300 px/s while held, 0 otherwise (no inertia) | 0.89 s flight → 267 px > 225 (max wrap distance) |

- **Rationale**: reaching any x in one normal bounce (thanks to wrap) plus gaps ≤ 120 (< 150)
  makes every stage climbable with normal bounces only (SC-009); springs and the extra jump are
  helpers, not requirements.

## R4 — Simulation loop

- `requestAnimationFrame` render with a fixed step of 1000/120 ms (accumulator); real delta
  clamped at 100 ms. `lastTime` reset on `resume()` and on returning to a visible tab. Draw once
  per frame. At the 900 px/s cap the pixel moves 7.5 px per substep, less than the 12-px platform
  thickness; landing uses the previous-bottom/current-bottom crossing test anyway, so it cannot
  tunnel.

## R5 — Stage generation (`buildStage`)

Counts per stage (40 platforms each; platform 1 and platform 40 of every stage are always
normal):

| Stage n | normal | spring | fragile | moving | gap range (px) | moving speed (px/s) | view auto-rise (px/s) |
| ------- | ------ | ------ | ------- | ------ | -------------- | ------------------- | --------------------- |
| 1       | 37     | 3      | 0       | 0      | 40–90          | —                   | 0                     |
| 2       | 29     | 3      | 4       | 4      | 45–100         | 50                  | 0                     |
| 3       | 23     | 3      | 7       | 7      | 50–110         | 60                  | 0                     |
| 4       | 18     | 2      | 10      | 10     | 55–115         | 70                  | 40                    |
| 5       | 14     | 2      | 12      | 12     | 60–120         | 80                  | 60                    |

- Kinds for platforms 2–39 are shuffled (Fisher–Yates) with the engine's random source, with one
  rule: never two fragile platforms in a row (re-shuffle up to 20 times, then swap offenders
  with the nearest non-fragile). So a crumbled step always has a solid neighbour.
- Altitudes: platform 1 of stage 1 sits one gap above the starting platform; each next platform
  is `previous + uniform(gapMin, gapMax)`. Stage n+1 starts one gap above stage n's platform 40.
  Max gap 120 < 150 (normal apex).
- Horizontal: `x = uniform(0, 450 − w)`. Moving platforms get `vx = ±speed` (random sign) and
  bounce between 0 and 450 − w.
- Stage top (border, bonus trigger) for stages 1–4: `platform40.top + 60`. Stage 5 has no border;
  its goal screen sits 90 above its platform 40 (within the 150 apex).
- Coins: 10 per stage, each above a different static platform (normal, spring or fragile; never
  moving, never platform 40), centred on it, 50–110 above its top (always inside a normal bounce
  from that platform).
- Expected stage heights ≈ 40 × mean gap ≈ 2 600 / 2 900 / 3 200 / 3 400 / 3 600 px; the whole
  climb ≈ 15 700 px. At the best sustained climb (~150 px per 0.9 s ≈ 165 px/s) a perfect run
  takes ≈ 95 s; typical winning runs 2–4 min (SC-010); most games end earlier.

## R6 — Camera

- Follow: after each substep, if the pixel's top is above 40 % of the view from the top
  (`h + 24 > camBottom + 360`), `camBottom` rises to keep it there. Never moves down.
- Auto-rise: in stage 4 and 5 (current level), `camBottom += rate · dt` (40 / 60 px/s) except
  while the rescue platform exists or during the final moment.
- Out of view: platforms and coins whose top is below `camBottom − 40` are dropped.

## R7 — Order inside one substep

1. Horizontal velocity from held input (left/right cancel); move x, wrap.
2. `vy -= G · dt` (capped at −900); move h.
3. Moving platforms move and bounce at the field edges.
4. Landing (only if `vy ≤ 0`): among platforms (including start and rescue) whose top lies
   between the pixel's previous bottom and current bottom and that overlap the pixel
   horizontally (testing x, x − 450, x + 450), take the highest: snap the bottom to its top,
   `vy = V_JUMP` (spring: `V_SPRING`), extra jump available again; if it has not scored and is one
   of the 200, `+10` and mark it; if fragile, remove it (it crumbles at once, after this bounce).
5. Coins: any coin within 20 px of the pixel centre (wrap-aware) → `+50`, removed.
6. Stage borders: while `pixelBottom > top(stage current)` and `current < 5` → `+250 × current`,
   `level = current + 1` (a spring may cross two borders in one flight: each counts once).
7. Goal: stage 5 only, pixel rect overlaps the screen rect → `+1 250 + 1 000 × lives`, won final
   moment.
8. Camera (R6), then the fall check: pixel top below `camBottom` → lose a life (R8).
9. Timers: rescue platform (2 000 ms), final moment.

- **Order matters for the edge cases**: a touch on the goal (step 7) ends the game before the fall
  check (step 8), so "touch first, then fall" resolves as a win.

## R8 — Lives, rescue and final moment

- 3 lives, none gained. Fall: `lives − 1`. If lives > 0: create the rescue platform (centred,
  top `camBottom + 70`), put the pixel centred on it with `vy = V_JUMP`, extra jump available;
  rescue lives 2 000 ms of play then disappears; while it exists the view does not auto-rise.
  Platforms already passed stay as they were (scored marks kept).
- If lives = 0: lost final moment.
- Final moment (1 000 ms, as La Culebrita/Cometa Loca): world frozen (no input, movement,
  pickups or camera); score fixed. Lost: the pixel appears at the bottom edge, half visible, in
  the loss colour with X eyes, sinking out over the second. Won: the pixel slides into the
  monitor, which lights up and pulses. Then final `onStats`, `onPhase("won" | "lost")`, `onEnd`
  once. `pause()` freezes it; `restart()` discards it without `onEnd`.

## R9 — Input ownership and held keys at start

- Keyboard on `window` (as the other engines): `ArrowLeft`/`KeyA` and `ArrowRight`/`KeyD` held
  move; `Space` keydown without `repeat` is the extra jump. `preventDefault()` for arrows and
  Space only while active. P / Escape / Enter / Space at "PRESS START" stay with `GameScreen`.
- `ignoreKeysBefore = performance.now()` at `start()`, `restart()` and `resume()`; a keydown with
  `timeStamp ≤ ignoreKeysBefore` is ignored, so the Space that starts the game does not spend the
  extra jump (and since `repeat` is ignored, holding it never triggers it either).
- Touch: `hold("left"|"right", down)`; `press("a")` → extra jump. `pause()` and `blur` clear held
  keys and inputs. `hold(input, false)` always applies; `hold(input, true)` only while active.

## R10 — Stats and events

- `onStats({ score, lives, level })` after `start()`/`restart()` and only on change; never after
  `onEnd` until `restart()`. Level = current stage (1–5).
- No assets: `onProgress(1, 1)` and `onReady()` on the first frame, as La Culebrita.
- `idle`: the scene (starting platform, pixel resting, first platforms) is drawn but frozen.

## R11 — Drawing and reduced motion

- Background: `bg` fill plus ~40 sparse 2×2 "dead pixel" dots in three parallax layers (0.2 /
  0.35 / 0.5 × camera movement), regenerated by wrapping vertically. No grid lines.
- Platforms: filled rounded bars. Normal: solid. Spring: same bar + zig-zag coil with a cap.
  Fragile: bar with two dark notches (cracks). Moving: bar with small chevrons at both ends.
  Rescue: outline bar, blinking (250-ms period).
- Pixel: square with two white eyes and dark pupils looking toward its movement; squashes
  slightly (1.2 × 0.8 for 80 ms) on landing.
- Coins: circle with a vertical shine stroke; slow "spin" (width oscillation 1 → 0.4).
- Goal screen: monitor frame with a stand and an inner screen; inner screen dark until the win.
- Stage borders: dashed lines.
- Wrapping pixel: drawn twice while it straddles an edge.
- Reduced motion (`matchMedia("(prefers-reduced-motion: reduce)")`, read each frame): rescue
  platform at 50 % opacity instead of blinking; no landing squash; coins do not spin; win shows
  the pixel inside the lit screen, steady; loss shows the pixel steady at the bottom edge in the
  loss colour. Bouncing, moving platforms, camera and parallax are gameplay/camera motion and do
  not change.

## R12 — Skins (`lib/games/salto-pixel/skins.ts`)

- Roles: `bg`, `dots` (+ alpha per layer), `pixel`, `eye`, `pupil`, `platform` (normal),
  `moving`, `fragile`, `crack`, `spring` (bar), `coil`, `rescue`, `coin`, `coinShine`, `border`,
  `monitor`, `screenOff`, `screenOn`, `loss`, and `glow` per role (shadowBlur, 0 = none).
- **Retro flavour**: four-colour "CGA" monitor (`#000000`, `#55FFFF`, `#FF55FF`, `#FFFFFF`)
  — no other game uses it (Bloques Bravos green handheld, La Culebrita green phosphor, Cometa
  Loca amber phosphor, Ladrillazo grey "Pocket"). The intake example "amber" was only an example
  and is already Cometa Loca's.
- Values in [data-model.md §4](./data-model.md#4-palettes-skinsts). The `skin-designer` agent
  audits them after implementation.

## R13 — Catalog, pages, leaderboard and docs

- Entry `salto-pixel`: add `engine`, `record: "8.640"` with the standard `TODO`, `duration: "< 3
min"`, the new description, and `controls` (3 desktop rows, hud, touch, tip, `pad: { vertical:
false, b: false }` matching the registry `touch`). Everything else unchanged. No home sample
  value cites Salto Pixel (`top5` has none; `achievements` unchanged).
- Pages: no change; `generateStaticParams` already covers `salto-pixel`; "Salto Pixel" already
  fits as a title (it is in the catalog today). Verify at 390/1440.
- Leaderboard: migration `<ts>_salto_pixel_leaderboard.sql` inserts `('salto-pixel', 11250,
10)`; `acceptsScores` switches every leaderboard on. Invariant: `leaderboard_games` = games with
  `engine` (5 rows).
- Docs: `CLAUDE.md` Architecture mentions Salto Pixel as the fifth engine (first Plataformas;
  ◀ ▶ held, A tapped for the extra jump; 3:4 like Bloques Bravos; `max_score` 11.250 is the sum
  of every scoring event). Update the stale rows of
  `.claude/skills/add-game/references/engine-contract-fit.md` (R0).

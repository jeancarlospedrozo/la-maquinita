# Research: Cometa Loca Integration

**Feature**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

There is no source game: every decision below is a design choice for an original game, checked
against the current code (`lib/games/engine.ts`, `components/game/engines.ts`,
`components/game/GameScreen.tsx`) and the worked example `lib/games/la-culebrita/`.

## R0 — Contract fit (v2.1, `specs/006-la-culebrita-integration/contracts/engine.md`)

| #   | Question (`.claude/skills/add-game/references/engine-contract-fit.md`) | Answer | Evidence in code                                                                                                         |
| --- | ---------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------ |
| 1   | Inputs are `EngineInput`, held or pressed, in the `touch` map?         | yes    | d-pad and A `"hold"`, B `"press"`; `TouchControls.wire()` handles both modes for every input, A follows `touch.a` (v2.1) |
| 2   | B fits the fixed "B · escudo" label?                                   | yes    | B activates the shield; `GameScreen.tsx` renders B when `buttons.b` is set and wires it with `wire("b")`                 |
| 3   | Phases map to `EnginePhase`; final moment inside `playing`?            | yes    | `idle → playing → won \| lost`, 1-s final moment as La Culebrita                                                         |
| 4   | Stats ⊆ `lives`, `lines`, `level`?                                     | yes    | `["lives", "level"]` like Ladrillazo; `MAX_LIVES` in `GameScreen` is 3, the game's starting lives                        |
| 5   | Mobile aspect `4/3` or `3/4`?                                          | yes    | 800×600 → `"4/3"` (`SCREEN_CLASSES["4/3"]`)                                                                              |
| 6   | Only `onError("sprites")` or no assets?                                | yes    | no assets: `onError` never fires                                                                                         |
| 7   | Notices fit an optional `Notice`, or none needed?                      | yes    | none (the wave shows as NIVEL)                                                                                           |

- **Decision**: fits contract v2.1 as it is. No change to `GameScreen.tsx`, `EngineDef` or the
  contract doc; only `EngineKey` gains `"cometa-loca"` (routine for every new engine). This
  feature documents its registry entry and inputs in
  [contracts/engine-entry.md](./contracts/engine-entry.md); 006's `contracts/engine.md` stays the
  current contract.
- **Alternatives considered**: a `Notice` with "OLA N" (rejected in intake: out of scope).

## R1 — Module layout and originality

- **Decision**: `lib/games/cometa-loca/rules.ts` holds constants and pure functions (multiplier,
  wave counts, fall speed, wave bonus, wave schedule builder taking a random source);
  `engine.ts` holds `createCometaLocaEngine(canvas, events)` (state, fixed-step loop, input,
  collisions, drawing); `index.ts` re-exports the shared types, `CANVAS_WIDTH`/`CANVAS_HEIGHT` and
  the factory. `components/game/CometaLocaCanvas.tsx` copies `LaCulebritaCanvas.tsx` (refs for
  events, engine created once, `destroy()` + `onHandle(null)` in cleanup), with `aria-label="Juego
Cometa Loca"` and **without** `[image-rendering:pixelated]` (smooth vector art).
- **Originality**: falling rocks that never split, no screen wrap, a ship that slides in 8
  directions without rotation or thrust, a scrap chain multiplier and a scrap-charged shield, a
  comet-and-scrap theme and the portal's neon palette.
- **Alternatives considered**: one file (rejected: rules are easier to review and reuse for the
  `max_score` check when pure).

## R2 — Sizes, speeds and hitboxes (800×600 logical field)

| Thing    | Drawn size                         | Hitbox (circle)                                    | Speed                        |
| -------- | ---------------------------------- | -------------------------------------------------- | ---------------------------- |
| Ship     | triangle 36 × 40, start (400, 540) | r 14 at its centre                                 | 360 px/s; diagonals × 1/√2   |
| Shot     | 4 × 16 lime bar                    | point at its tip vs. asteroid radius               | 720 px/s up                  |
| Asteroid | r 16 / 24 / 34 (S / M / L)         | shots: full radius; ship: 0.8 × radius (forgiving) | 120 + 30 × (n − 1) px/s down |
| Scrap    | gold piece ~20 px                  | pickup when centre distance < 30                   | same as the wave's asteroids |
| Shield   | cyan ring r 40                     | breaks an asteroid when distance < 40 + radius     | follows the ship             |

- The ship is clamped so it stays fully inside the field (x ∈ [18, 782], y ∈ [20, 580]).
- Opposite directions cancel per axis (← and → held → no horizontal move).
- **Rationale**: a forgiving ship hitbox feels fair in a dodge game; generous scrap pickup rewards
  routing. Wave-6 objects cross the field in ~2.2 s, readable at 60 fps.

## R3 — Simulation loop

- **Decision**: `requestAnimationFrame` render with a fixed simulation step of 1000/120 ms
  (accumulator); real delta clamped at 100 ms (at most 12 substeps per frame). `lastTime` reset
  on `resume()`, so paused time is never simulated. Draw once per frame.
- **Rationale**: at 720 px/s a shot moves 6 px per substep, less than the smallest asteroid's
  diameter (32 px), so it cannot tunnel through, even under CPU throttling.
- **Alternatives considered**: variable step (rejected: tunnelling at low frame rates); swept
  collision tests (more code for the same result).

## R4 — Order inside one substep

1. Ship velocity from held input; move and clamp the ship.
2. Fire: if fire is held, cooldown ≤ 0 and fewer than 4 shots → new shot at the nose, cooldown
   160 ms.
3. Spawn the schedule's due events (R5).
4. Move shots, asteroids and scrap.
5. Shots vs. asteroids: each shot hits the first asteroid it overlaps, is removed and removes 1
   hit point; at 0 the asteroid breaks and adds `points × multiplier`.
6. Shield (if active) vs. asteroids: overlapping asteroids break with no points.
7. Ship vs. scrap: collect (R7).
8. Ship vs. asteroids, only if neither shielded nor recovering: first overlap → hit (R8); the
   recovery that starts makes later overlaps in the same substep harmless (one life per instant).
9. Cull: shots above the top; asteroids below the bottom (nothing happens); scrap below the bottom
   → chain = 0.
10. Timers: shield, recovery, wave (R5). The wave timer runs last, so a fatal hit in the same
    substep as the end of wave 6 wins over the victory (spec edge case).

## R5 — Waves and spawn schedule

- **Decision**: at the start of wave n, `rules.buildWave(n, random)` returns a sorted list of
  spawn events within `SPAWN_WINDOW_MS` = 28 000:
  - Asteroids: count 9 + 3n; sizes = n + 3 of each (an exact third), shuffled (Fisher–Yates).
    The window is split into equal slots, one per asteroid; each spawns at a random time in the
    first 80 % of its slot. This spreads pressure evenly with no clumps and no long gaps.
  - Scrap: count 4 + n, same slot method on its own slots.
  - Horizontal position: random in [r + 4, 800 − r − 4]; up to 6 tries to avoid overlapping any
    object still within 80 px of the top; otherwise the last try is kept.
  - Objects enter from y = −r with the wave's fall speed, stored per object.
- Wave timer counts play time only. At 30 000 ms: `+100 × n`; if n < 6 → level n + 1, carry the
  overshoot, build the next schedule; if n = 6 → `+600 + 500 × lives` and start the won final
  moment.
- **Rationale**: exact counts per wave are what make `max_score` an exact bound; jittered slots
  keep randomness without breaking counts.
- **Alternatives considered**: Poisson arrivals (rejected: counts not exact, possible clumps).

## R6 — Fire and shield

- Fire is held when Space (keyboard) or A (touch `hold`) is down. The first shot fires at once
  when fire starts and the cooldown has elapsed; then every 160 ms; never more than 4 shots alive.
- Shield: `X` keydown without `repeat`, or `press("b")`. Works only when the gauge is 5/5 and the
  shield is off: active 2 000 ms, gauge = 0. Scrap collected meanwhile refills the gauge.

## R7 — Scoring and chain (pure functions in `rules.ts`)

- `multiplier(chain) = min(1 + ⌊chain / 2⌋, 5)`.
- Asteroid broken by shots: `ASTEROID_POINTS[size] × multiplier(chain)` with 10 / 20 / 30.
- Scrap: `10 × multiplier(chain)` with the chain **before** this piece; then `chain += 1`,
  `gauge = min(gauge + 1, 5)`.
- Reset `chain = 0` on a hit and on scrap leaving the bottom; chain carries over waves.
- Wave bonus `100 × n`; win bonus `500 × lives`. Every increment is a multiple of 10.

## R8 — Lives, recovery and final moment

- 3 lives. A hit: lives − 1, asteroid broken without points, chain 0, recovery 2 000 ms. If lives
  reach 0 → lost final moment.
- Final moment (1 000 ms, as La Culebrita): the world freezes (no movement, spawns, collisions or
  input; score fixed); only the effect animates. Lost: the ship bursts into red lines expanding
  over the second; won: the ship flashes gold. Then `onStats` (final), `onPhase("won" | "lost")`,
  `onEnd` once. `pause()` freezes it; `restart()` discards it without `onEnd`.

## R9 — Input ownership and held keys at start

- Keyboard on `window` (as the other engines): arrows and `KeyW/KeyA/KeyS/KeyD` held move, `Space`
  held fires, `KeyX` pressed activates the shield. `preventDefault()` for arrows and Space only
  while active. P / Escape / Enter / Space at "PRESS START" stay with `GameScreen`.
- Held state is a set of key codes plus a set of touch inputs; the direction combines both.
- `ignoreKeysBefore = performance.now()` at `start()`, `restart()` and `resume()`; a keydown with
  `timeStamp ≤ ignoreKeysBefore` is ignored. So the Space press that starts the game does not
  fire; if Space stays held, the OS key repeat (later time stamps) starts firing, matching the
  spec ("only if still held after the game is running").
- `pause()` and window `blur` clear both held sets. `hold(input, false)` is always applied;
  `hold(input, true)` only while active. `press()` only handles `"b"`.

## R10 — Stats and events

- `onStats({ score, lives, level })` after `start()`/`restart()` and only on change; never after
  `onEnd` until `restart()`. Level = current wave.
- No assets: ready on the first frame (`onProgress(1, 1)`, `onReady()`), as La Culebrita.

## R11 — Drawing and reduced motion

- Colours (mirroring `app/globals.css` tokens): ink `#0B0B1A` background, pink `#FF2E88` ship,
  cyan `#00E5FF` and muted violet `#A59FC7` asteroids, gold `#FFD60A` scrap and multiplier dots,
  lime `#39FF14` shots, cyan shield and gauge, danger `#FF3B3B` explosion, line `#2A2347` unlit
  dots/segments.
- Starfield: three layers of fixed random stars (created in the factory), scrolling at 12 / 24 /
  48 px/s.
- Asteroids: irregular 9-vertex polygons (radius factor 0.75–1, generated at spawn), translucent
  fill + glowing stroke, slow rotation (0.3–0.8 rad/s); one crack line per hit taken (no flash).
- Scrap: rotating gold bolt-like piece with glow.
- Ship: pink triangle with glow and a short static cyan flame; recovery blinks (200 ms period).
- Shield: glowing cyan ring; its alpha fades during its last 500 ms (no blinking).
- In-canvas indicators, no text: multiplier = 5 dots top-left (lit count = multiplier); shield
  gauge = 5 segments top-right (lit = charge; glow when full).
- Reduced motion (`matchMedia("(prefers-reduced-motion: reduce)")`, read each frame): no starfield
  scroll, no asteroid/scrap rotation, recovering ship at 50 % opacity instead of blinking, final
  moment shows the ship solid red or gold (no burst, no flash). Falling and ship movement are
  gameplay and unchanged.

## R12 — Catalog and sample content (`lib/data.ts`)

- Entry `cometa-loca`: add `engine: "cometa-loca"`, `record: "12.480"` with the standard `TODO`
  comment, the new description, and `controls` (3 desktop rows, hud, touch, tip, `pad: { vertical:
true, b: true }` matching the registry `touch`). Name, slug, category, badge, difficulty,
  players, duration, rating, votes, plays, popularity, dates and taglines unchanged.
- `top5`: move kaiser_88 · Cometa Loca to 5th with `"15.880"`; the other four move up.
- `achievements`: "Leyenda" desc → "Supera 15.000 pts".
- `useFavorites` default (`cometa-loca`, `ladrillazo`) and `featuredGame` (first entry) unchanged.

## R13 — Pages, leaderboard and docs

- Pages: no change; `generateStaticParams` already covers `cometa-loca`; the title "Cometa Loca"
  already fits (it is in the catalog today).
- Leaderboard: migration `<ts>_cometa_loca_leaderboard.sql` inserts `('cometa-loca', 17550, 10)`;
  `acceptsScores` switches every leaderboard on. Invariant: `leaderboard_games` = games with
  `engine` (4 rows).
- Docs: `CLAUDE.md` Architecture mentions Cometa Loca as the fourth engine (first Shooter; d-pad +
  A held, B tapped for the shield; `max_score` 17.550 is an exact bound). The contract reference
  stays 006 v2.1.

# Research: La Culebrita Integration

**Feature**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)

No source game exists: every rule comes from the spec and its clarifications. Each decision
below records what was chosen, why, and what was rejected. The current code wins over older
docs: the engine contract is v2 (`specs/005-bloques-bravos-integration/contracts/engine.md`),
already generalized by 005.

## R0 — Contract fit (add-game test, against the code of 005)

| #   | Question (v2 terms)                                                       | Result      | Why                                                                                                                                                                                             |
| --- | ------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Can every input be sent as `press`/`hold` with the pad buttons it uses?   | **partial** | ◀ ▲ ▼ ▶ are presses (fits). A must be **held** (accelerate), but `GameScreen` wires the A button as `onClick` → `press("a")` only; `touch.a: "hold"` is declared by the type but ignored for A. |
| 2   | Do the phases map to `idle / playing / won / lost`?                       | yes         | The 1-s final moment stays inside `playing` (R7); no new phase.                                                                                                                                 |
| 3   | Are the HUD stats a subset of `lives / lines / level`?                    | yes         | `["level"]`.                                                                                                                                                                                    |
| 4   | Is the screen shape one of `mobileAspect` `"4/3" \| "3/4"` (desktop 4:3)? | yes         | `"4/3"`: 20×15 grid on 800×600.                                                                                                                                                                 |
| 5   | Can only declared asset groups fail?                                      | yes         | No assets; `onError` never fires.                                                                                                                                                               |
| 6   | Notices through the registry `Notice`?                                    | yes         | None needed: the golden fruit and the final moment are drawn, without text.                                                                                                                     |

**Decision**: one small generalization first (contract v2.1, [contracts/engine.md](./contracts/engine.md)):
the A button honours `touch.a`. With `"press"` (Ladrillazo, Bloques Bravos) it behaves exactly as
today; with `"hold"` it sends `hold("a", true)` on `pointerdown` and `hold("a", false)` on
`pointerup` / `pointercancel` / `pointerleave` while playing. On "PRESS START" a tap on A still
starts the game in both modes. Plus the routine addition of `"la-culebrita"` to `EngineKey`.

**Alternatives rejected**: A as a tap toggling acceleration (less direct, and the user agreed
"mantén A"); B for acceleration (B is not shown for this game and the design's B is "escudo").

## R1 — Field and canvas

**Decision**: `COLS = 20`, `ROWS = 15`, `CELL = 40` → canvas 800×600 (4:3), the same logical
size as Ladrillazo. Wrapper class keeps `[image-rendering:pixelated]` because fruit is pixel art
drawn on integer 5-px pixels (8×8 bitmaps in a 40-px cell).

**Rationale**: 4:3 matches the cabinet on desktop and mobile without letterboxing; 40-px cells
stay ≥ 17 CSS px at 390 px wide, enough to read the snake's direction.

**Alternatives**: 32×24 cells of 25 px (too small on phones); a 3:4 mobile grid (two grid sizes
would change `max_score` per device).

## R2 — Timing loop

**Decision**: `requestAnimationFrame` loop with `dt` clamped to 100 ms (as Bloques Bravos). A
step accumulator advances the snake while `accum ≥ stepMs`, where
`stepMs = (160 − 10 × (level − 1)) / (accelerating ? 2 : 1)` → 160…70 ms, 80…35 ms when
accelerating. The golden-fruit timer and the final-moment timer count the same game `dt`.
`resume()` and `restart()` reset `lastTime`, so paused time is never simulated.

**Rationale**: Fixed logical steps keep the grid exact at any frame rate; at 35 ms per step and
60 fps the loop may run two steps in one frame, which the `while` handles without skipping
collision checks.

## R3 — Turns

**Decision**: a queue of at most 2 directions. A new direction is compared with the last queued
one (or the current direction if the queue is empty) and rejected if equal or opposite. Each
step takes at most one direction from the queue. Keyboard `e.repeat` events are ignored, so OS
key repeat never fills the queue.

## R4 — Movement, collision, growth

**Decision**: the snake is an array of cell indices (head first) plus a 300-cell occupancy
array. On each step: next head = head + direction; outside the grid → crash. "Grows" is true
when the next head is the normal fruit's cell. The tail cell counts as free unless the snake
grows on this step (spec edge case). Entering an occupied cell → crash.

## R5 — Fruit, golden fruit and the win

**Decision**:

- On eating a normal fruit: `score += 10 × level` (level before eating), `eaten += 1`,
  `level = min(10, 1 + ⌊eaten / 10⌋)`, the snake keeps its tail (grows by one).
- If the snake now has 300 cells → win (R7). Otherwise a new normal fruit goes on a random free
  cell (not snake, not golden). If the only free cell holds the golden fruit, the golden fruit
  is removed (its points are lost) and the normal fruit takes that cell. This can only happen in
  the last cells of a near-perfect game and never raises the maximum.
- If `eaten % 10 === 0` and no golden fruit is on the board: a golden fruit goes on a random free
  cell (not snake, not the normal fruit) with 5 000 ms of game time. No free cell → it does not
  appear.
- On eating the golden fruit: `score += 50`, it disappears; the snake does not grow.
- The golden fruit blinks (visible 125 ms / hidden 125 ms) in its last 1 500 ms; with reduced
  motion it is drawn at 50 % opacity instead (R8).

**Random**: `Math.random()` inside the engine only (runs in effects, Cache Components rule).

## R6 — Score limits

**Decision**: `max_score = 26 650`, `score_step = 10` (derivation in
[data-model.md](./data-model.md#leaderboard-limits-database)). The engine never needs a cap: the
rules cannot exceed the maximum. Every increment is 10 × level or 50.

## R7 — Final moment (clarification 2)

**Decision**: on a crash or a win the engine sets an internal `ending = { won, left: 1000 }`
while the contract phase stays `"playing"`. While ending: no step, no input, the golden timer
stops; `left` decreases with game `dt` (so pause freezes it). Drawing: crash → head alternates
danger red / normal every 125 ms; win → whole snake alternates gold / lime. Reduced motion →
solid red head or solid gold snake. At `left ≤ 0`: `emitStats()`, `setPhase(won ? "won" :
"lost")`, `onEnd({ score, won })` once. `restart()` during the final moment discards it (no
`onEnd`).

**Rationale**: keeping `playing` means `GameScreen` needs no change for this (pause, Reiniciar
and the HUD keep working), and `onEnd` still fires once.

## R8 — Reduced motion (clarification 3)

**Decision**: the factory creates `matchMedia("(prefers-reduced-motion: reduce)")` (guarded
for its absence) and `draw()` reads `.matches` each frame, so a change applies at once without a
listener. Only blinking/flashing is affected; movement is gameplay.

## R9 — Keyboard and focus

**Decision**: engine-owned `keydown`/`keyup` on `window`, active only while playing, not paused
and not ending. Arrows and `KeyW/A/S/D` → turn (no repeat); `Space` down → accelerate, `Space` up
→ stop (keyup always clears, even when inactive). `preventDefault()` on arrows and Space while
active. Keys whose `timeStamp` ≤ the last `start()`/`restart()` are ignored, so the Space that
pressed "PRESS START" does not count; OS repeats of a still-held Space arrive later and start
acceleration (spec edge case). `blur`, `pause()` and `restart()` clear acceleration and the turn
queue. `GameScreen` keeps P / Escape / Enter / Space on "PRESS START" (unchanged).

## R10 — Touch

**Decision**: registry `touch: { up: "press", down: "press", left: "press", right: "press",
a: "hold" }`, `aLabel: "A · acelerar"`. `press(dir)` → turn (same queue); `hold("a", down)` →
accelerate. The pad's `controls.pad` stays `{ vertical: true, b: false }` (used by demo-mode
flags only, kept consistent).

## R11 — Look (original, neon)

**Decision** (all drawn with canvas primitives, colours from `app/globals.css` tokens):

- Background `ink` `#0B0B1A`; grid lines `line` `#2A2347` at 0.5 px.
- Snake body: `lime` `#39FF14` rounded squares inset 3 px, joined to the next segment so the body
  reads as one tube; head slightly larger with two eyes (white with `ink` pupils) placed towards
  the direction of travel. A soft glow (`shadowBlur`) only on the head and the fruits, to keep
  the per-frame cost flat.
- Normal fruit: an original 8×8 pixel-art berry (pink `#FF2E88` body, shade pixels as the body
  with a translucent black overlay `rgba(0,0,0,0.3)`, lime two-pixel leaf, one white shine
  pixel), 5 px per pixel, centred in the cell.
- Colours are only the portal tokens (`ink`, `line`, `lime`, `pink`, `gold`, `danger`) plus white;
  shades and highlights are translucent black/white overlays (`rgba(0,0,0,…)`,
  `rgba(255,255,255,…)`), as Bloques Bravos draws its block highlights. No extra hex colours
  (constitution II).
- Golden fruit: the same silhouette in `gold` `#FFD60A` with a white sparkle and a gold glow.
- Crash: `danger` `#FF3B3B`. No text, ever.
- `public/games/snake-assets/` is deleted; nothing from it (nor any other third-party art) is
  used.

## R12 — Catalog entry and copy

**Decision** (new object in `games`, `lib/data.ts`):

| Field          | Value                                                                                                                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `slug`, `name` | `la-culebrita`, "La Culebrita"                                                                                                                                                                                                                         |
| `category`     | "Clásicos"                                                                                                                                                                                                                                             |
| `record`       | "4.820" (≤ 26.650, multiple of 10) with the usual `TODO` (real record in Supabase)                                                                                                                                                                     |
| `engine`       | `"la-culebrita"`                                                                                                                                                                                                                                       |
| `badge`        | `NEW`                                                                                                                                                                                                                                                  |
| difficulty …   | "Media", "1 jugador", "3–10 min"                                                                                                                                                                                                                       |
| sample stats   | `rating` 4.5, `votes` "214", `plays` "8K", `popularity` 74, `releasedAt` "2026-12-02"                                                                                                                                                                  |
| `tagline`      | "Come, crece y no te muerdas la cola."                                                                                                                                                                                                                 |
| `taglineShort` | "Come y crece."                                                                                                                                                                                                                                        |
| `description`  | "Una culebrita de neón con hambre de sobra. Cada fruta la alarga y, cada 10, sube el nivel y corre más; entonces aparece una fruta dorada que solo dura 5 segundos. Si chocas con la pared o con tu cola, se acabó; si llenas todo el tablero, ganas." |

Controls (`GameControls`):

- `desktop`: `["←","↑","↓","→"]` "Girar (o W A S D)"; `["ESPACIO"]` "Acelerar (mantener)";
  `["P"]` "Pausa". The detail panel's key column does not wrap, so 8 keycaps on one row would
  widen it; WASD goes in the label, like Ladrillazo's "(o el ratón)".
- `hud`: "← ↑ ↓ → · WASD girar", "ESPACIO acelerar", "P pausa".
- `touch`: "Táctil: cruceta para girar, mantén A para acelerar."
- `tip`: "Consejo: la fruta dorada dura 5 segundos; no te la juegues contra la pared."
- `pad`: `{ vertical: true, b: false }`.

Home editorial lists (`popularGames`, `newReleases`) follow the design's order and stay as they
are; the game appears in the catalog, "Clásicos" and the novelties sort through `releasedAt`.

## R13 — Pages and Next.js

**Decision**: no page change. `generateStaticParams` already maps every catalog game, so
`/juegos/la-culebrita` and `/juegos/la-culebrita/jugar` prerender; the title fit handles the new
name. No new Next.js API is used (the registry's `next/dynamic` with `ssr: false` is reused as
in 005).

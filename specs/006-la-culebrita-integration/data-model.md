# Data Model: La Culebrita Integration

**Feature**: [spec.md](./spec.md) · **Research**: [research.md](./research.md) · **Contract**:
[contracts/engine.md](./contracts/engine.md)

## Leaderboard limits (database)

`public.leaderboard_games` gains one row in a new migration
(`supabase/migrations/<timestamp>_la_culebrita_leaderboard.sql`, created with
`npx supabase migration new la_culebrita_leaderboard`):

| slug             | max_score | score_step |
| ---------------- | --------- | ---------- |
| `ladrillazo`     | 1500      | 10         |
| `bloques-bravos` | 999999    | 1          |
| `la-culebrita`   | **26650** | **10**     |

**max_score 26 650 — exact derivation** (the game can be won, so this is a maximum, not a cap):

- Board 20 × 15 = 300 cells; the snake starts with 3 → at most **297** normal fruits.
- A normal fruit is worth 10 × the level before eating it; level = min(10, 1 + ⌊eaten / 10⌋).
  - Fruits 1–10 at level 1 … fruits 81–90 at level 9: 10 × 10 × (1 + 2 + … + 9) = **4 500**.
  - Fruits 91–297 (207 fruits) at level 10: 207 × 100 = **20 700**.
- A golden fruit (50) can appear after fruits 10, 20, … 290: at most **29** → **1 450**.
- Total: 4 500 + 20 700 + 1 450 = **26 650**.

**score_step 10**: every increment is 10 × level or 50.

Cheating below the maximum is the accepted risk (feature 004). Invariant:
`select slug from leaderboard_games` = games with `engine` in `lib/data.ts`
(`ladrillazo`, `bloques-bravos`, `la-culebrita`). `scores`, the RPC functions and
`lib/leaderboard.ts` are unchanged.

## Catalog — `Game` (`lib/data.ts`)

| Field              | Change                                                            |
| ------------------ | ----------------------------------------------------------------- |
| `engine?`          | type `EngineKey`, now including `"la-culebrita"`                  |
| new `la-culebrita` | full entry with `engine`, `controls`, Spanish copy (research R12) |
| `record`           | "4.820" (≤ 26 650, multiple of 10), with the `TODO` comment       |

`GameControls` shape unchanged: 3 `desktop` rows, 3 `hud` lines, `touch`, `tip`,
`pad: { vertical: true, b: false }`.

## Engine registry entry — `EngineDef` (`components/game/engines.ts`)

| Field          | `la-culebrita`                                                             |
| -------------- | -------------------------------------------------------------------------- |
| `Canvas`       | `LaCulebritaCanvas` (800×600, pixelated)                                   |
| `credit`       | —                                                                          |
| `mobileAspect` | `"4/3"`                                                                    |
| `stats`        | `["level"]`                                                                |
| `sound`        | `false`                                                                    |
| `touch`        | `{ up: "press", down: "press", left: "press", right: "press", a: "hold" }` |
| `aLabel`       | "A · acelerar"                                                             |
| `Notice`       | —                                                                          |

## Engine stats — `EngineStats`

| Field   | La Culebrita        |
| ------- | ------------------- |
| `score` | 0 … 26 650, step 10 |
| `level` | 1 … 10              |

`onStats` fires after `start()`/`restart()` and when score or level change.

## La Culebrita engine state (in memory, `lib/games/la-culebrita/`)

| Name               | Type / range                                       | Notes                                                    |
| ------------------ | -------------------------------------------------- | -------------------------------------------------------- |
| `snake`            | `number[]` cell indices (`y × 20 + x`), head first | starts `[row 7: x 5, 4, 3]`, length 3 … 300              |
| `occupied`         | `Uint8Array(300)`                                  | 1 where the snake is                                     |
| `dir`              | `"up" \| "down" \| "left" \| "right"`              | starts `"right"`                                         |
| `turns`            | up to 2 directions                                 | each checked against the one before (no 180°, no repeat) |
| `fruit`            | cell index \| `null`                               | `null` only after the win                                |
| `golden`           | `{ cell, left: ms } \| null`                       | `left` from 5 000; blinks under 1 500                    |
| `eaten`            | 0 … 297                                            | normal fruits only                                       |
| `score`            | 0 … 26 650                                         |                                                          |
| `level`            | 1 … 10                                             | `min(10, 1 + ⌊eaten / 10⌋)`, updated after scoring       |
| `accelerating`     | boolean                                            | Space / A held; cleared on blur, pause, restart          |
| `accum`            | ms                                                 | step accumulator                                         |
| `ending`           | `{ won, left: ms } \| null`                        | final moment, `left` from 1 000                          |
| `phase`            | `idle \| playing \| won \| lost`                   | `ending` happens inside `playing`                        |
| `ignoreKeysBefore` | ms timestamp                                       | start-key guard                                          |

### Step time

| Level | Normal (ms) | Accelerating (ms) |
| ----- | ----------- | ----------------- |
| 1     | 160         | 80                |
| 5     | 120         | 60                |
| 10    | 70          | 35                |

`stepMs = (160 − 10 × (level − 1)) / (accelerating ? 2 : 1)`.

### State transitions

```text
idle ──start()──▶ playing ──crash──▶ playing+ending(lost, 1 s) ──▶ lost  (onEnd won:false)
                     │      └─300 cells─▶ playing+ending(won, 1 s) ──▶ won   (onEnd won:true)
                     │
   any ──restart()──▶ playing (fresh session; a pending ending is discarded, no onEnd)
   pause()/resume(): freezes steps, golden timer and ending timer
```

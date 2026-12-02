# Data Model: Bloques Bravos Integration

**Feature**: [spec.md](./spec.md) · **Research**: [research.md](./research.md) · **Contract**:
[contracts/engine.md](./contracts/engine.md)

## Leaderboard limits (database)

`public.leaderboard_games` gains one row in a new migration
(`supabase/migrations/<timestamp>_bloques_bravos_leaderboard.sql`):

| slug             | max_score | score_step |
| ---------------- | --------- | ---------- |
| `ladrillazo`     | 1500      | 10         |
| `bloques-bravos` | 999999    | 1          |

- **max_score 999 999**: an endless game; it is a cap, not a derivation. Clearing N lines only
  in groups of four scores ≈ 10·N² + 90·N (800 × level per four lines with level =
  ⌊lines/10⌋ + 1, plus ≈ 36 hard-drop points per piece), so 999 999 ≈ 310 such lines — far
  beyond a normal session. The engine caps the score at 999 999 (it never produces more), so a
  saved score never fails `invalid_score`. Cheating below the cap is the accepted risk (004).
- **score_step 1**: soft drop adds single points, so every integer is reachable.
- Invariant: `select slug from leaderboard_games` = games with `engine` in `lib/data.ts`
  (`ladrillazo`, `bloques-bravos`).
- `scores`, RPC functions and `lib/leaderboard.ts`: unchanged.

## Catalog — `Game` (`lib/data.ts`)

| Field                  | Change                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `engine?`              | type becomes `EngineKey` (from `lib/games/engine.ts`): `"ladrillazo" \| "bloques-bravos"` |
| `bloques-bravos` entry | gains `engine: "bloques-bravos"`, `controls` (R11), new `description`                     |
| `record`               | stays "456.900" (≤ 999 999, step 1) with its `TODO` comment                               |

`GameControls` shape is unchanged. Bloques Bravos values: 3 `desktop` rows, 3 `hud` lines,
`touch`, `tip`, `pad: { vertical: true, b: false }` (see research R11). The development check
"≤ 3 desktop rows" keeps guarding it.

## Engine registry entry — `EngineDef` (`components/game/engines.ts`)

See [contracts/engine.md](./contracts/engine.md#registry--componentsgameenginests-use-client)
for fields and the values of both engines.

## Engine stats — `EngineStats`

| Field   | Ladrillazo | Bloques Bravos  | Demo (GameScreen) |
| ------- | ---------- | --------------- | ----------------- |
| `score` | yes        | yes (≤ 999 999) | simulated         |
| `lives` | yes (0–3)  | —               | simulated (3)     |
| `level` | yes (1–3)  | yes (1…)        | derived           |
| `lines` | —          | yes (0…)        | —                 |

## Bloques Bravos engine state (in memory, `lib/games/bloques-bravos/`)

| Name               | Type / range                            | Notes                                      |
| ------------------ | --------------------------------------- | ------------------------------------------ |
| `board`            | 20 × 10 of `0..8`                       | 0 empty, 1–8 piece colour index            |
| `current`          | `{ type 1..8, shape number[][], x, y }` | spawn x = ⌊10/2⌋ − ⌊w/2⌋, y = 0            |
| `next`             | same                                    | shown in the side column                   |
| `score`            | 0 … 999 999                             | `min(999999, score + points)`              |
| `lines`            | 0 …                                     |                                            |
| `level`            | 1 …                                     | ⌊lines / 10⌋ + 1, updated after scoring    |
| `dropInterval`     | 100 … 1000 ms                           | `max(100, 1000 − (level − 1) × 90)`        |
| `dropAccum`        | ms                                      | reset to 0 at each gravity step            |
| `phase`            | `idle` \| `playing` \| `lost`           |                                            |
| `held`             | `{ left, right, down }` + repeat timers | touch holds; cleared on blur/pause/restart |
| `ignoreKeysBefore` | ms timestamp                            | start-key guard                            |

### Pieces (`pieces.ts`, unchanged from source)

| #   | Piece  | Matrix                 | Colour                       |
| --- | ------ | ---------------------- | ---------------------------- |
| 1   | I      | 4×4, row 1 full        | `#00E5FF` cyan               |
| 2   | O      | 2×2                    | `#FFD60A` gold               |
| 3   | T      | 3×3                    | `#FF2E88` pink               |
| 4   | S      | 3×3                    | `#39FF14` lime               |
| 5   | Z      | 3×3                    | `#FF3B3B` danger             |
| 6   | J      | 3×3                    | `#4D7CFF`                    |
| 7   | L      | 3×3                    | `#FF9F1C`                    |
| 8   | tuerca | 3×3 ring, empty centre | `#A59FC7` muted + centre dot |

### Scoring

| Event                           | Points                                            |
| ------------------------------- | ------------------------------------------------- |
| 1 / 2 / 3 / 4 lines             | 100 / 300 / 500 / 800 × level (before the update) |
| Soft drop (↓ or ▼), per row     | +1                                                |
| Hard drop (Space or A), per row | +2                                                |
| Any addition                    | capped at 999 999                                 |

### Phase transitions

```text
(load) ──onReady──▶ idle ──start()──▶ playing ──spawn collides──▶ lost ──onEnd(score, won:false)
                      ▲                  │ ▲
                      └──── restart() ───┘ └── pause()/resume() (no phase change)
restart() from any phase → playing (fresh board, 0 / 0 / level 1)
```

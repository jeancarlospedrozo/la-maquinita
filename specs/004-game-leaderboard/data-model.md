# Data Model: Real game leaderboards

Phase 1 of [plan.md](./plan.md). Database objects live in one migration
(`supabase/migrations/<timestamp>_leaderboard.sql`); `lib/supabase/database.types.ts` is regenerated
with `npm run db:types`.

## Tables

### `leaderboard_games`

Games that accept real scores. Seeded by the migration.

| Column       | Type                          | Rules                                  |
| ------------ | ----------------------------- | -------------------------------------- |
| `slug`       | `text` PK                     | Matches `Game.slug` in `lib/data.ts`   |
| `max_score`  | `integer` not null            | `> 0`                                  |
| `score_step` | `integer` not null, default 1 | `> 0`; every score is a multiple of it |

Seed: `('ladrillazo', 1500, 10)`.

RLS: enabled. Policy `leaderboard_games_read` — `select` for `anon, authenticated` using `true`
(public, non-sensitive). No write policies.

### `scores`

One saved result (spec entity "Score entry").

| Column       | Type                                   | Rules                                                      |
| ------------ | -------------------------------------- | ---------------------------------------------------------- |
| `id`         | `bigint` identity PK                   |                                                            |
| `game_slug`  | `text` not null                        | FK → `leaderboard_games.slug`                              |
| `initials`   | `char(3)` not null                     | `check (initials ~ '^[A-Z0-9]{3}$')`                       |
| `score`      | `integer` not null                     | `check (score >= 0)`; range/step checked in `submit_score` |
| `player_id`  | `uuid` not null                        | Anonymous browser id; never returned to other viewers      |
| `created_at` | `timestamptz` not null default `now()` | Set by the database, never by the client                   |

Indexes:

- `(game_slug, score desc, created_at asc)` — top-N per game and rank.
- `(game_slug, created_at desc)` — period filters and per-game rate limit.
- `(player_id, created_at desc)` — personal best and per-player rate limit.

RLS: enabled, **no policies**. `anon`/`authenticated` have no direct access; everything goes through
the functions below (see research R2 and the plan's Complexity Tracking).

No updates or deletes from the portal (FR-013).

## Ordering and rank

Order: `score desc, created_at asc` (ties: first saved ranks higher). Rank:
`row_number() over (partition by game_slug order by score desc, created_at asc)` within the period
filter, so positions are always distinct.

## Derived views (function results, not tables)

- **Leaderboard view**: top `limit` rows of one game and period, each with `rank`, `initials`,
  `score`, `created_at`, `is_mine`; plus `my_best` — the viewer's best row in that period with its
  rank (or null).
- **Game summary**: all-time record (`score`, `initials`), the viewer's all-time best, and the score
  needed to enter the all-time top 10 (null while fewer than 10 entries) — used by the play screen
  to decide whether to ask for initials (FR-004).
- **Global records**: per game with entries in the period, its top row (`game_slug`, `initials`,
  `score`, `created_at`, `is_mine`), ordered by `created_at desc`.

## Client-side state

| Key (`localStorage`) | Value   | Notes                                                                        |
| -------------------- | ------- | ---------------------------------------------------------------------------- |
| `lm-player`          | UUID v4 | Created on first read; if storage fails, an in-memory id is used for the tab |
| `lm-initials`        | 3 chars | Last initials saved, to prefill the record screen                            |

## Front-end model changes (`lib/data.ts`)

- Remove sample leaderboard data: `gameLeaderboard`, `rankingTable`, `podium`, and Ladrillazo's
  `leaderboard`, `recordHolder`, `personalBest`; remove the optional `Game` fields `leaderboard`,
  `recordHolder`, `personalBest` and the `LeaderboardRow` type (replaced by types in
  `lib/leaderboard.ts`).
- Keep `top5`, `Game.record` and `currentPlayer.handle/coins` (out of scope, research R7), with a
  `TODO` on each.
- "Accepts scores" = `game.engine !== undefined` (helper `acceptsScores(game)`).

## Validation summary

| Rule                                              | Where                                         | Spec               |
| ------------------------------------------------- | --------------------------------------------- | ------------------ |
| Initials `^[A-Z0-9]{3}$`                          | UI (save disabled until filled) + table check | FR-001, Edge cases |
| Initials not in blocklist                         | `submit_score`                                | Edge cases         |
| Game accepts scores                               | `submit_score` (FK + lookup)                  | FR-003             |
| `0 ≤ score ≤ max_score`, multiple of `score_step` | `submit_score`                                | FR-005, SC-003     |
| ≤ 5 saves/min per player, ≤ 60/min per game       | `submit_score`                                | FR-005             |

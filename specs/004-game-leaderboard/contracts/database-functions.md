# Contract: database functions (Supabase RPC)

All functions: `language plpgsql` or `sql`, `security definer`, `set search_path = ''` (objects
schema-qualified), `grant execute ... to anon, authenticated`, `revoke ... from public`.
Period values: `'today' | 'week' | 'month' | 'all'` (research R6). Any other value raises
`invalid_period`.

## `submit_score(p_game text, p_initials text, p_score integer, p_player uuid) returns jsonb`

Validates and inserts one score.

Success: `{ "ok": true, "rank": <all-time rank of the new row>, "is_record": <rank = 1> }`

Failure: raises an exception whose `MESSAGE` is one of these codes (client maps them to Spanish):

| Code                | When                                                               |
| ------------------- | ------------------------------------------------------------------ |
| `game_not_accepted` | `p_game` not in `leaderboard_games`                                |
| `invalid_initials`  | not `^[A-Z0-9]{3}$` after `upper()`                                |
| `blocked_initials`  | in the blocklist                                                   |
| `invalid_score`     | null, negative, `> max_score` or not a multiple of `score_step`    |
| `rate_limited`      | ≥ 5 rows for `p_player` or ≥ 60 rows for `p_game` in the last 60 s |
| `invalid_player`    | `p_player` is null (the seam maps it to `unavailable`)             |

## `get_leaderboard(p_game text, p_period text, p_player uuid, p_limit int default 10, p_offset int default 0) returns jsonb`

```json
{
  "rows": [{ "rank": 1, "initials": "LUZ", "score": 1380, "created_at": "…", "is_mine": false }],
  "my_best": { "rank": 38, "initials": "PAO", "score": 640, "created_at": "…" } | null,
  "has_more": true
}
```

`p_limit` is clamped to 1–50. `p_player` may be null (then `is_mine` is always false and `my_best`
null). Unknown game → empty `rows`.

## `get_game_summary(p_game text, p_player uuid) returns jsonb`

```json
{
  "record": { "initials": "LUZ", "score": 1380 } | null,
  "my_best": 640 | null,
  "top10_threshold": 960 | null
}
```

`top10_threshold` is the 10th all-time score, null while there are fewer than 10 entries (then any
score qualifies).

## `get_global_records(p_period text, p_player uuid) returns jsonb`

```json
{
  "rows": [
    {
      "game_slug": "ladrillazo",
      "initials": "LUZ",
      "score": 1380,
      "created_at": "…",
      "is_mine": false
    }
  ]
}
```

One row per game with entries in the period, ordered by `created_at desc`.

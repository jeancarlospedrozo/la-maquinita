# Research: Real game leaderboards

Phase 0 of [plan.md](./plan.md). Each decision resolves an open point from the Technical Context.

## R1. Where leaderboards are read: client, not server

**Decision**: Every leaderboard read (detail page, play screen record, Rankings) happens in the
browser, from client components that already exist (`GameLeaderboard`, `GameScreen`,
`RankingsView`), through the data seam `lib/leaderboard.ts`. Pages stay fully prerendered.

**Rationale**:

- "Tú" highlighting and "Tu récord" depend on the anonymous player id in `localStorage`, which only
  the browser knows. A server read would still need a second client read for the viewer's row.
- The period tabs are already client state; fetching per tab on the client avoids sending three
  periods in the HTML.
- No caching or invalidation to design: a saved score appears on the next load or tab change
  (SC-002) without `use cache`/`revalidateTag` plumbing.
- Pages keep their current static shell and instant navigation (feature 003); the leaderboard area
  has its own skeleton (SC-004: "the rest of the page never waits for it").

**Alternatives considered**:

- Server Component read with `"use cache"` + `cacheTag` per game, invalidated from a server action
  on submit: better first paint and SEO, but needs a server action, cache tags and a second client
  pass for "tú". Worth revisiting when sessions exist and the server knows the viewer.
- Server read inside `<Suspense>` (dynamic): makes every detail page render per request for data
  that is identical for all viewers.

## R2. How scores are written: a database function, not a table insert

**Decision**: The browser calls a Postgres function `submit_score(...)` (Supabase RPC) with the
publishable key. The function is `SECURITY DEFINER` with a fixed `search_path`, validates every
input, applies the rate limit and inserts the row. The `scores` table has RLS enabled and **no
policies for `anon`/`authenticated`**, so it cannot be read or written directly.

**Rationale**:

- All validation (initials format, blocklist, score range and step, rate limit) runs in one place
  the client cannot skip.
- The anonymous player id is stored but never returned to other viewers; with a direct-select
  policy every visitor could read every player id and impersonate "tú".
- Ranking (`rank()` with tie-break by `created_at`) and period filtering are SQL; doing them in
  functions keeps the client simple and the payload small.

**Alternatives considered**:

- Direct `insert` with an RLS `with check` policy plus check constraints: cannot express the rate
  limit or the blocklist cleanly, and reads would expose `player_id` unless column privileges are
  revoked (easy to undo by accident).
- Next.js server action that calls the database: adds per-IP rate limiting later, but today the
  server has no secret key either, so it would call the same function with the same key. Kept as a
  follow-up (see R7).

## R3. Anonymous player identity

**Decision**: On first need, the browser creates a random UUID (`crypto.randomUUID()`) and keeps it
in `localStorage` under `lm-player`. It is sent with `submit_score` and with reads (to compute the
viewer's rows). The last initials used are remembered under `lm-initials` to prefill the record
screen. Both keys are read in effects and handlers through `lib/player.ts` (no render-time reads), and
tolerate storage being unavailable (constitution, Technology Constraints).

**Rationale**: Matches the spec's assumption (no accounts). A UUID gives no information about the
person, and accounts can later claim scores by player id.

**Alternatives considered**: Supabase anonymous sign-in. It would give a real `auth.uid()` for RLS,
but the session handling (`createServerClient`, `proxy.ts`) is explicitly deferred to the sessions
feature (feature 001), and anonymous users count toward auth quotas.

## R4. Score validation and Ladrillazo's maximum

**Decision**: A table `leaderboard_games` lists the games that accept scores, with `max_score` and
`score_step`. Seed: `ladrillazo`, max 1500, step 10. `submit_score` rejects scores that are
negative, above `max_score`, or not multiples of `score_step`.

**Rationale**: Ladrillazo awards `BLOCK_POINTS = 10` per block and its three levels hold
72 + 42 + 36 = 150 blocks, so 1500 is exact (`lib/games/ladrillazo/levels.ts`). A table, not
constants in the function, lets a future engine be enabled with one seed row. The front end
derives "accepts scores" from `Game.engine` in `lib/data.ts`; `quickstart.md` checks that both lists
agree.

**Alternatives considered**: Validating on the client only (useless against forged requests).
Server-side replay of the game (out of scope; spec accepts forging as a known limit).

## R5. Rate limit

**Decision**: `submit_score` rejects the call when the same `player_id` saved 5 or more scores in
the last 60 seconds, and when the whole game received 60 or more in the last 60 seconds (a coarse
global brake against id rotation). Rejection returns a typed error code, shown as
"Demasiados intentos. Espera un momento y vuelve a intentarlo."

**Rationale**: A real game of Ladrillazo takes minutes; 5 per minute never limits honest play. The
per-player limit alone is bypassed by inventing ids, so the per-game ceiling caps the damage.

**Alternatives considered**: Per-IP limit (needs the server to see the IP, see R7). CAPTCHA
(friction on an arcade flow; disproportionate today).

## R6. Periods and time zone

**Decision**: Computed in SQL against `America/Bogota`:

| Period              | Rule                                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| `today` ("Hoy")     | `created_at >= date_trunc('day', now() at time zone 'America/Bogota') at time zone 'America/Bogota'` |
| `week` ("Semana")   | `created_at >= now() - interval '7 days'`                                                            |
| `month` ("Mes")     | `created_at >= now() - interval '30 days'`                                                           |
| `all` ("Histórico") | no filter                                                                                            |

**Rationale**: FR-007. Rolling windows for week/month avoid empty boards on Mondays.

## R7. Out of scope, recorded as follow-ups

- Home page "Top 5" (`top5`) and the per-game `record` shown on game cards and the home hero stay
  sample catalog data (spec scope note: catalog content is out of scope). For Ladrillazo this means
  the card's record can differ from the real leaderboard until the catalog moves to the backend;
  `lib/data.ts` gets a `TODO` pointing to `get_global_records`.
- Per-IP rate limiting through a server action or edge function.
- Moderation tooling: abusive rows are deleted from the Supabase dashboard (FR-013).
- Nav coins/profile (`currentPlayer.handle`, `coins`) stay sample data (accounts feature).

## R8. Next.js constraints checked

- No new Next.js API is used: reads and writes run in client effects and handlers, so Cache
  Components rules are unaffected. Server pages stop passing `globalRecord`, `globalHolder` and
  `personalBest` to `GameScreen`; the detail page's "Tu récord" stat becomes a small client leaf.
- `getBrowserSupabase()` returns `null` on the server and when the config is missing; the seam maps
  that to the `unavailable` state (FR-012, SC-005), so `npm run build` without `.env.local` works.

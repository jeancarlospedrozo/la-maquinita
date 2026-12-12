# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

La Maquinita is a Spanish-language arcade games portal built with Next.js 16 (App Router), React 19, and Tailwind CSS v4. All UI copy is in Spanish, except the design's arcade terms "PRESS START", "GAME OVER" and "INSERT COIN TO CONTINUE" (closed list, Principle I of the constitution in `.specify/memory/constitution.md`). Features are built with Spec Kit: each one has its spec, plan, tasks and contracts in `specs/NNN-<name>/`. The screens come from the Claude Design project "La Maquinita.dc.html" (desktop 1440 px plus mobile 390 px variants). They are implemented responsively in one tree: unprefixed classes are mobile and `lg:` is desktop.

## Commands

```bash
npm run dev        # dev server (localhost:3000)
npm run build      # production build; also validates Cache Components prerender rules
npm run lint       # ESLint (next core-web-vitals + typescript, includes React Compiler rules)
npm run format     # Prettier (with prettier-plugin-tailwindcss class sorting); format:check to verify
npx tsc --noEmit   # typecheck; run `npx next typegen` first if PageProps/LayoutProps route types are missing
npm run db:check   # verify the Supabase connection (exit 0 ok · 2 config · 3 unreachable · 4 key rejected)
```

The `db:*` scripts for the Supabase CLI are listed under [Supabase](#supabase).

There is no test suite.

A project hook (`.claude/settings.json` → `.claude/hooks/format-and-lint.mjs`) runs Prettier and, for JS/TS files, `eslint --fix` after every Write/Edit. Unfixable ESLint errors are reported back (exit 2) and must be fixed.

## Next.js config that shapes the code

`next.config.ts` enables `cacheComponents` and `partialPrefetching`. Consequences:

- Runtime data (`searchParams`, `cookies()`, etc.) must be read inside a `<Suspense>` boundary. `app/juegos/page.tsx` awaits `searchParams` in a child component wrapped in Suspense, and the fallback is `CatalogSkeleton`.
- Dynamic routes (`/juegos/[slug]`, `/juegos/[slug]/jugar`) use `generateStaticParams` over `games` so they prerender.
- `params` counts as URL data too, even with `generateStaticParams`: both game pages are non-async and await `params` in a child inside `<Suspense>` (fallbacks `DetailSkeleton` and `PlaySkeleton`), so client navigations show UI at once. Never `await params` at the top of a page. Because `notFound()` then runs after streaming starts, unknown slugs render the not-found page with status 200 and `noindex` (`dynamicParams` is unavailable with Cache Components). Development does not prefetch, so check instant navigation with `npm run build && npx next start`.
- Avoid `usePathname`/`useSearchParams` in shared layout chrome. Each page passes its active tab explicitly: `<SiteShell active="juegos">`.
- `Date.now()`/`Math.random()` are only used in client effects or handlers, never during render. `Countdown` starts at `null` and fills in after mount.
- Page and layout props use the global `PageProps<"/route">` / `LayoutProps<"/route">` helpers. `params` and `searchParams` are Promises.

## Architecture

- `lib/data.ts` holds the mock catalog content (games, categories, home "Top 5", tournament, nav player) plus small helpers (`getGame`, `acceptsScores`, `positionColor`, `pad2`). It stands in for a future API. `TODO` comments mark where real fetching or saving should go. It no longer holds leaderboards: `Game.record` and `top5` are still sample catalog data.
- `lib/leaderboard.ts` is the only way UI code reads or saves scores (contract: `specs/004-game-leaderboard/contracts/leaderboard-seam.md`). It runs in the browser only (call it from effects and handlers), never rejects, and returns `unavailable` / `not-accepted` states that every leaderboard renders. Leaderboards are read client-side, so pages stay prerendered. Only games with `engine` accept scores (`acceptsScores`); the rest show "próximamente".
- `lib/skin.ts` remembers the skin chosen per game in `localStorage` (`lm-skins`, a JSON object slug → `SkinKey`; missing or invalid values fall back to `clasico`) through `useSkin(slug)`, a `useSyncExternalStore` hook whose server snapshot is `clasico`, so pages stay prerendered.
- `lib/player.ts` keeps the anonymous player identity in `localStorage`: `lm-player` (UUID that marks "tú" and is sent with every save) and `lm-initials` (last initials, prefilled on the record screen). There are no accounts yet.
- `lib/supabase/` is the only place that creates Supabase clients (see [Supabase](#supabase)).
- `lib/useFavorites.ts` is a `localStorage`-backed favorites store shared through `useSyncExternalStore`.
- Routes: `/` (home), `/juegos` (catalog), `/juegos/[slug]` (detail), `/juegos/[slug]/jugar` (play) and `/rankings` (global records and per-game leaderboards, read client-side in `components/rankings/RankingsView.tsx`).
- `components/SiteShell.tsx` wraps every portal page with the desktop nav, mobile top bar, footer, and the fixed mobile tab bar. The play screen (`/juegos/[slug]/jugar`) deliberately renders without it ("modo foco").
- `components/ui.tsx` holds server-safe shared primitives (`GameCard`, `Placeholder`, `BadgeTag`, `Blink`, `SegmentedTabs`, …). Interactive pieces live in `"use client"` files grouped per screen: `components/catalog`, `detail`, `game`, `rankings`.
- `components/game/GameScreen.tsx` is a state machine: `loading → start → playing ⇄ pause → over | record` (plus `error` when a real engine's assets fail to load). Games with `engine` set in `lib/data.ts` mount a real engine in the canvas area; every other game keeps the demo mode, which simulates score and lives. Only engine games reach `record`, and only when the score qualifies (beats this browser's best or enters the all-time top 10); saving shows its own saving/error/retry states.
- Real engines live in `lib/games/<slug>/`: framework-free TypeScript with no import-time side effects, created inside an effect and released with `destroy()` on unmount. They follow the contract in `specs/006-la-culebrita-integration/contracts/engine.md` (v2.1, supersedes 005's v2 and 002's v1) plus its skins addition in `specs/008-game-skins/contracts/skins.md` (v2.2): shared types in `lib/games/engine.ts` (`EngineKey` is also `Game.engine`), named touch inputs through `press(input)` / `hold(input, down)`, and optional stats (`lives`, `lines`, `level`). Each engine is registered in `components/game/engines.ts` (`next/dynamic` with `ssr: false`) with the fields `GameScreen` reads instead of hard-coding a game: `mobileAspect` (desktop is always 4:3), HUD `stats`, `sound` (false hides "Sonido"), the touch pad `touch` map (the A button follows `touch.a` too: tapped, or held while playing) and `aLabel`, an optional `Notice` overlay and `credit`. Assets, if any, load from `public/games/<slug>/`. The engine draws no text: notices and end screens are portal overlays. Ladrillazo was the first (ported from `references/arkanoid/`; its notices live in `components/game/LadrillazoNotice.tsx`). Bloques Bravos is the second (ported from `references/tetris/`: drawn blocks, no assets, silent, score capped at 999.999 because the game is endless). La Culebrita is the third, an original snake game designed for the portal (no reference): drawn neon art, no assets, silent, A or Space held to accelerate, a 1-s text-free final moment kept inside `playing` before `won`/`lost`; it can be won by filling the 20×15 board, so its `max_score` 26.650 is exact. Cometa Loca is the fourth and the first Shooter: an original dodge-and-shoot game that upgraded the existing demo entry (no reference; drawn neon art, no assets, silent). The d-pad and A are held to move and auto-fire, B is tapped for the scrap-charged shield (the fixed "B · escudo" label fits), and it is won by surviving six 30-s waves. Its `max_score` 17.550 is a strict upper bound derived from the fixed counts per wave; no real game reaches it. It fits contract v2.1 unchanged; its registry entry is documented in `specs/007-cometa-loca-integration/contracts/engine-entry.md`. Salto Pixel is the fifth and the first Plataformas: an original climbing game that upgraded the existing demo entry (no reference; drawn art, no assets, silent; 450×600 and 3:4 like Bloques Bravos). The pixel bounces by itself and wraps through the side edges; ◀ ▶ are held to steer and A (or Space) is tapped for one extra jump per flight. Five generated stages of 40 platforms (normal, spring, fragile, moving) and 10 coins lead to the goal screen that wins the game; the view only rises and climbs by itself in stages 4–5; a fall costs a life and drops a centred rescue platform that never scores. Its `max_score` 11.250 is the sum of every scoring event. Its registry entry is documented in `specs/009-salto-pixel-integration/contracts/engine-entry.md`. `references/` stays untouched and is ignored by ESLint and Prettier. To add the next real game with its leaderboard, use the `/add-game` skill (`.claude/skills/add-game/`). To decide which game that should be, ask the read-only `game-scout` subagent (`.claude/agents/game-scout.md`): it scores candidates against the catalog, the engine contract and the leaderboard limits, and ends with the `/add-game` line to run. Every real game has at least three skins: `clasico` (default, the game's own look), `neon` (brighter, glow) and `retro` (≤ 5 colours, no glow, a flavour of its own). Each engine keeps every colour, alpha and glow in `lib/games/<slug>/skins.ts` (`SKINS: Record<SkinKey, Palette>`; no hex or `rgb(a)` literal elsewhere in the engine), takes `options.skin` at creation and swaps palettes with `setSkin` without reloading; its `*Canvas.tsx` wrapper passes the `skin` prop. Ladrillazo recolours its sprite sheet once per skin at load (`deriveSheet` in `sprites.ts`) and paints its own background. The player picks the skin with `SkinPicker` ("Aspecto": Clásico / Neón / Retro) on the start and end overlays of engine games only; choosing never starts a game (the global key handler ignores `[data-skin-picker]`). Palette values and their checks: `specs/008-game-skins/palettes.md`. To check a game's skins or to design them for a new engine, ask the read-only `skin-designer` subagent (`.claude/agents/skin-designer.md`): it audits each engine against the skins contract, proposes neon and retro palettes, and ends with the line to run.
- Per-game copy for controls, the loading tip and the touch pad comes from the optional `Game.controls` field, with `defaultControls` as fallback. The record, personal best and leaderboards come from `lib/leaderboard.ts`. The detail page's controls panel is limited to 3 rows (checked in development): its height drives the detail grid's column widths through the 16:9 trailer, and more rows push the page past 1440 px.
- The detail page title fits its column without breaking words: `lib/titleFit.ts` computes the longest word's width from exact Silkscreen glyph advances, and the title sits in a `@container` whose font size is `min(56px, 100cqi / width)`.

## Styling

- Design tokens are defined in `app/globals.css` via `@theme inline`. Colors include `ink`, `panel`, `line`, `text`, `muted`, `pink`, `cyan`, `gold`, `lime`, and `danger`. Fonts are `font-sans` (Space Grotesk), `font-mono` (JetBrains Mono), and `font-pixel` (Silkscreen), loaded with `next/font` in `app/layout.tsx`.
- Arcade effects are plain CSS classes prefixed `lm-` in `globals.css`: `lm-blink`, `lm-pulse`, `lm-scan`, `lm-stripes*` placeholders, `lm-btn-primary`, `lm-btn-ghost`, `lm-card`, `lm-neon-pink`, `lm-crt`. Reuse them rather than re-inlining glow and shadow values.
- Matching the design pixel-for-pixel depends on two quirks of the reference. First, it inherits `line-height: normal`, so `globals.css` resets Tailwind's 1.5 default, including the `--text-*--line-height` tokens. Second, it uses `box-sizing: content-box`, so a border adds to the declared size. Give any element with both an explicit size (`h-*`, `size-*`, `w-*`, `aspect-*`) and a border the `box-content` class.
- `lm-*` classes live in `@layer components`, so Tailwind utilities can override them (e.g. `max-lg:shadow-[…]` on `lm-btn-primary`).
- The CRT scanline overlay is rendered once in the root layout. It is toggled through `html[data-crt="off"]` by `CrtToggle`. The blink, pulse, and scan animations respect `prefers-reduced-motion`.

## Supabase

The portal is connected to a Supabase project. Leaderboards (scores) live there and are reached only through `lib/leaderboard.ts`; everything else still comes from `lib/data.ts`. Specs: `specs/001-supabase-integration/`, `specs/004-game-leaderboard/`.

### Scores access model

- `leaderboard_games` lists the games that accept scores (`max_score`, `score_step`); it must match the games with `engine` in `lib/data.ts`. Public `select` policy.
- `scores` has RLS enabled and **no policies**: `anon` cannot read or write it directly, so `player_id` is never exposed. All access goes through `SECURITY DEFINER` functions with `search_path = ''`: `submit_score` (validates initials, blocklist, score range/step, rate limit), `get_leaderboard`, `get_game_summary`, `get_global_records`. Errors are raised as codes (`invalid_score`, `rate_limited`, …) that the seam maps to Spanish text.
- To enable scores for a new engine game, add its row to `leaderboard_games` in a new migration.

### Entry points (`lib/supabase/`)

- `config.ts`: `readSupabaseConfig()` validates the public env vars. It has no imports, so `scripts/db-check.ts` can use it too.
- `server.ts`: `getServerSupabase()`. It is guarded by `server-only`, so importing it from a Client Component fails the build. It is stateless: it never reads cookies or headers, so it never makes a route dynamic.
- `client.ts`: `getBrowserSupabase()`. It returns one `createBrowserClient` (`@supabase/ssr`) instance per tab. It returns `null` during server render, so call it from effects or handlers.
- `database.types.ts`: generated by `npm run db:types`. Never edit it by hand.

Both getters return `null` when the config is missing. Callers must fall back to `lib/data.ts`, so the build and every page work without `.env.local`.

Components and pages never import `@supabase/*` directly.

Sessions are not set up yet. Neither the cookie-based `createServerClient` nor `proxy.ts` session refresh exists; both will arrive with the sessions feature. Any server read that needs a user session must live inside `<Suspense>` (Cache Components).

### Environment

Copy `.env.template` to `.env.local` (git-ignored). A plain `.env` is still read as a fallback, but `.env.local` takes precedence, as in Next.js.

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are public and inlined into the browser bundle. Use only the publishable key (`sb_publishable_…`); a `sb_secret_…` value is rejected as invalid.
- `SUPABASE_PROJECT_REF` and `SUPABASE_DB_PASSWORD` are used only by the CLI scripts.
- `SUPABASE_DB_URL` (optional, CLI only): session pooler URL. When set, `db:push` uses it instead of ref + password. Needed on networks without IPv6 (e.g. WSL), where the direct database host is unreachable.
- No secret or service-role key is configured. If one is ever needed, read it only inside `lib/supabase/server.ts` and never give it the `NEXT_PUBLIC_` prefix.
- The hosting environment needs the two `NEXT_PUBLIC_*` variables set at build time.

### Database workflow

Migrations are developed locally first. The local stack needs Docker.

```bash
npm run db:start                      # start local Supabase (Docker); prints local URL and keys
npm run db:status                     # show local URL / publishable key again
npx supabase migration new <name>     # creates supabase/migrations/<timestamp>_<name>.sql
npm run db:reset                      # re-apply all migrations from scratch on the local DB
npm run db:types                      # regenerate lib/supabase/database.types.ts from the local DB
npm run db:stop
# after PR review, once per machine: npx supabase login
npm run db:link                       # once per clone: link the CLI to SUPABASE_PROJECT_REF
npm run db:push -- --dry-run          # preview what would be applied to the remote project
npm run db:push                       # apply pending migrations to the remote project
```

To run the portal against the local stack, set `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` and use the publishable key from `db:status` in `.env.local`. Restore the remote values afterwards.

Rules:

- Never try out schema changes on the remote project. Every change is a migration file committed with its regenerated `database.types.ts`.
- Every new table MUST enable Row Level Security in the same migration that creates it, with explicit policies. Anything not allowed is denied.

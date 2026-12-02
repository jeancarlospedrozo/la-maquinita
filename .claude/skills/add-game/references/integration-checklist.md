# Integration checklist

Every touchpoint of a real game, distilled from features 002, 003 and 004. `<slug>` is the
catalog slug, `<Name>` its PascalCase name. Ladrillazo is the worked example for each item.

## 1. Engine — `lib/games/<slug>/`

Example: `lib/games/ladrillazo/` (`levels.ts`, `sprites.ts`, `engine.ts`, `index.ts`).

- Framework-free TypeScript: no React, no Next.js imports.
- **No import-time side effects**: no listeners, no `new Audio`, no image loading, no globals.
  Everything starts inside the factory, which only runs in the browser (in an effect).
- `index.ts` exports the public types (`EnginePhase`, `EngineStats`, `EngineEvents`,
  `EngineHandle`) and the factory `create<Name>Engine(canvas, events, options?: { assetBase?:
  string })`, default `assetBase` `/games/<slug>`. If shared types already live outside
  `lib/games/ladrillazo/` (contract generalized), import them instead of redeclaring.
- Fixed logical resolution (canvas `width`/`height` attributes) so the original constants stay
  identical; CSS scales it. Pointer coordinates are scaled by `logicalWidth / rect.width`.
- `requestAnimationFrame` loop with delta clamped (Ladrillazo: 1/30 s). After `resume()` or the
  tab coming back, reset `lastTime` so the paused interval is never simulated.
- No React render per frame: `onStats` only fires when a value changes, `onPhase` only on
  transitions.
- The engine draws **no text**. Every notice, end screen and score display is a portal overlay
  in `GameScreen`.
- Input owned by the engine: game keys on `window` with `preventDefault()` only while started
  and not paused; pointer on the canvas (`touch-action: none`). The key that starts the game at
  "PRESS START" must not also trigger an action (ignore until its `keyup`). `blur` clears held
  keys. `GameScreen` keeps P / Escape (pause), Enter/Space on "PRESS START", initials entry and
  `visibilitychange` → pause.
- Assets: images loaded with `new Image()` + `decode()`, progress reported through
  `onProgress`; an image failure fires `onError` and `retryAssets()` reloads it. Sounds use one
  `HTMLAudioElement` per effect, `play()` rejections swallowed: sounds never error and never
  block `onReady`. `setMuted(true)` skips `play()`.
- `onEnd({ score, won })` fires exactly once per session; `destroy()` is idempotent and
  cancels the loop, removes every listener and stops sounds. No event after `destroy()`.
- Keep the gameplay logic as close to the reference as possible (port, don't redesign): same
  constants, maps, rules and scoring.

## 2. Canvas wrapper — `components/game/<Name>Canvas.tsx`

Copy the pattern of `components/game/LadrillazoCanvas.tsx`:

- `"use client"`, default export, props `EngineCanvasProps` from `./engines`.
- Events and `onHandle` read through refs, engine created once in an effect with an empty
  dependency list, `handle.destroy()` and `onHandle(null)` in the cleanup.
- `<canvas>` with the logical `width`/`height`, Spanish `aria-label` ("Juego <Nombre>"),
  `block size-full bg-black object-contain [image-rendering:pixelated]` (drop `pixelated` for
  vector-style games).

## 3. Registry — `components/game/engines.ts`

- Add `"<slug>"` to `EngineKey`.
- Add the entry: `Canvas: dynamic(() => import("./<Name>Canvas"), { ssr: false })` and the
  `credit` string if the assets need one.
- If the contract was generalized, fill the new per-engine fields (aspect, pad map, notices).

## 4. Catalog — `lib/data.ts`

- Add `"<slug>"` to the `Game.engine` union (keep it in sync with `EngineKey`).
- Catalog entry with `engine: "<slug>"` and `controls` (`GameControls`): at most **3**
  `desktop` rows (003 FR-010: the controls panel height drives the detail grid widths through
  the 16:9 trailer), short `hud` lines, `touch` sentence, loading `tip`, `pad` flags. All
  Spanish.
- Sample `record` must be achievable (≤ `max_score`, multiple of `score_step`) and keep its
  `TODO` comment: the real record comes from Supabase.
- When upgrading a demo entry, keep slug, name and visuals unless the user asked otherwise; fix
  `tagline`/`description` to describe the real game.
- `acceptsScores(game)` is `game.engine !== undefined`: with `engine` set, every leaderboard
  (detail, play screen, Rankings) switches from "próximamente" to real data automatically.

## 5. Assets — `public/games/<slug>/`

- Copy (never move) the needed files from `references/<name>/`. Served at `/games/<slug>/…`.
- Prefer the original files; convert only when the browser can't play them.

## 6. Leaderboard — new Supabase migration

- `npx supabase migration new <slug>_leaderboard`, with only:

  ```sql
  -- <Nombre>: <razonamiento de max_score>.
  insert into public.leaderboard_games (slug, max_score, score_step)
  values ('<slug>', <max_score>, <score_step>);
  ```

- Never edit an existing migration. No change to `scores`, the RPC functions or
  `lib/leaderboard.ts` is expected; if one seems needed, it is a separate spec.
- `npm run db:reset` → `npm run db:types` (commit the regenerated
  `lib/supabase/database.types.ts`, even if unchanged) → after PR review
  `npm run db:push -- --dry-run` → `npm run db:push`.
- Invariant: `select slug from leaderboard_games` equals the games with `engine` in
  `lib/data.ts`.

## 7. Pages (003 rules) — `app/juegos/[slug]/`

- No change expected: both pages already await `params` inside `<Suspense>` with
  `DetailSkeleton` / `PlaySkeleton`, and `generateStaticParams` covers every catalog game.
  Never `await params` at the top of a page.
- The detail title fits automatically (`lib/titleFit.ts` + `@container`); a new name needs no
  tuning. Check it at 390 and 1440 px.
- The play page passes `engine={game.engine}` and the controls to `GameScreen`; a new engine
  works through the registry.

## 8. Play screen — `components/game/GameScreen.tsx`

- Changes only when the contract is generalized (see engine-contract-fit.md): slot aspect,
  touch pad actions, HUD stats, engine notices.
- Ladrillazo-specific behaviour (4:3 slot, `EngineNotice` texts "PULSA ESPACIO…", "NIVEL N
  COMPLETADO", lives hearts, level counter) must not be copied to a game that lacks it, and
  must stay identical for Ladrillazo.
- Record qualification (`qualifies`), saving states and end screens need no change.

## 9. Docs

- `CLAUDE.md` → Architecture: mention the new engine next to Ladrillazo; describe any contract
  change.
- If the contract changed: the feature's `contracts/engine.md` becomes the current contract,
  and `CLAUDE.md` points to it instead of 002's.
- Feature `quickstart.md` from verification.md.

# Research: Game Skins

Decisions for [spec.md](./spec.md). Palettes: [palettes.md](./palettes.md). Contract:
[contracts/skins.md](./contracts/skins.md).

## R0 · Current state (verified in code, 2026-12-09)

- No skin system: no `SkinKey`, no `skins.ts`, no skin option in any engine factory.
- All four engines run their `requestAnimationFrame` loop and call `draw()` every frame in every
  phase, idle included (`bloques-bravos/engine.ts:273-274`, `la-culebrita/engine.ts:265-266`,
  `cometa-loca/engine.ts:426-427`, `ladrillazo/engine.ts:361-362`). A palette swap therefore
  shows on the next frame with no extra redraw call.
- Factories: `createLadrillazoEngine(canvas, events, options: { assetBase? })`; the other three
  take `(canvas, events)` and note they need no `assetBase`.
- The four `components/game/*Canvas.tsx` wrappers create the engine once in a `useEffect([])`,
  reading callbacks through refs.
- `GameScreen` start overlay is one full-area `<button>` (PRESS START); the `over` overlay has
  "↻ Reintentar", which calls `start()` → `handle.restart()` → `playing`. The game never returns
  to `start` after the first game.
- A global `keydown` handler starts on Enter/Space in `start` and restarts on Enter in `over`.
- `lib/useFavorites.ts` is the existing pattern for a `localStorage` store shared with
  `useSyncExternalStore`, with a server snapshot.

## R1 · How the engine learns the skin: creation option + `setSkin`

- **Decision**: contract v2.2 = v2.1 plus (a) `options.skin?: SkinKey` on every factory (initial
  skin, default `clasico`) and (b) `EngineHandle.setSkin(skin: SkinKey): void`, which swaps the
  active palette; the loop redraws on the next frame. Game state is untouched.
- **Rationale**: remounting the engine with `key={skin}` would re-run loading. For Ladrillazo it
  reloads the sheet and sounds, and `GameScreen` would stay in `start` while the new engine is not
  ready (`start()` before `onReady` is a no-op in the engine but moves the screen to `playing`),
  a real bug. `setSkin` is instant, has no loading and no flash.
- **Alternatives**: remount via `key` (rejected above); creation option only and no change after
  mount (fails FR-011).
- **Spec impact**: FR-016 said "exactly one addition"; amended to the two members above.

## R2 · Where the selector lives and when it can be used

- **Decision**: a `SkinPicker` with the three options on the `start` overlay (below PRESS START
  and the record line) and on the `over` overlay (below the buttons), only for engine games. Not
  on `loading`, `error`, `playing`, `pause` or `record`.
- **Rationale**: after the first game the screen never returns to `start` (R0), so a picker only
  there would force a reload to change skin. `over` is the natural "between games" moment and the
  engine is in `won`/`lost`, so changing the palette cannot affect play. This keeps "never during
  a game" (spec US1.3).
- **Spec impact**: FR-010 and US1.4 amended to "start and end screens".

## R3 · Start overlay markup

- **Decision**: the `start` overlay becomes a `div`; PRESS START is a full-area `<button>` layer
  (`absolute inset-0`, same `aria` text) behind the content; the visible texts sit on top with
  `pointer-events-none`, and the picker on top with `pointer-events-auto`. Looks unchanged apart
  from the picker.
- **Rationale**: a radio group inside a `<button>` is invalid HTML (nested interactive content)
  and breaks clicks and screen readers.
- **Keyboard**: the global handler ignores Enter/Space when `event.target` is inside the picker
  (`closest("[data-skin-picker]")`), so choosing a skin never starts or restarts a game.

## R4 · Picker semantics and look

- **Decision**: `role="radiogroup"` with `aria-label="Aspecto"`, three `role="radio"` buttons
  with `aria-checked`, roving `tabIndex` and ←/→ to move, labels "Clásico", "Neón", "Retro".
  Visuals reuse the `SegmentedTabs` classes (`bg-line text-cyan` when active, `text-muted`
  otherwise) in a compact `font-mono` row; the component lives in `components/game/SkinPicker.tsx`.
- **Rationale**: a setting is a radio group, not tabs; `SegmentedTabs` is `role="tablist"`. No
  new tokens or glow values (constitution II).

## R5 · Remembering the choice

- **Decision**: new `lib/skin.ts` (client): `SKINS = ["clasico","neon","retro"] as const`,
  `DEFAULT_SKIN = "clasico"`, `SKIN_LABELS`, `isSkinKey()`, and `useSkin(slug)` returning
  `[skin, setSkin]` through `useSyncExternalStore` over `localStorage["lm-skins"]` (JSON object
  slug → skin). Server snapshot is `clasico`. Invalid JSON, non-object values or unknown skins
  read as `clasico`; unknown slugs are ignored; `setItem` failures are swallowed (the in-memory
  cache still updates, so the choice holds for the visit).
- **Rationale**: same pattern as `useFavorites`; the server snapshot keeps prerendered HTML and
  the first client render identical (Cache Components, FR-013). Per-game map per user decision.
- **Alternatives**: one key per game (`lm-skin-<slug>`), rejected: harder to validate and clean.

## R6 · Palette modules per engine

- **Decision**: each engine gets `lib/games/<slug>/skins.ts` exporting its own `Palette` type and
  `SKINS: Record<SkinKey, Palette>`. The drawing code reads a `let pal = SKINS[skin]` captured in
  the factory closure; every colour constant and colour literal moves out of `rules.ts`,
  `pieces.ts` and the draw functions. `clasico` copies today's values exactly.
- **Rationale**: `Record<SkinKey, Palette>` makes a missing skin or role a type error, which is
  how the "at least three skins" rule is enforced for future games. Palettes stay data, no
  import-time side effects.
- **Check**: after the move, `grep -nE "#[0-9a-fA-F]{3,8}|rgba?\(" lib/games/<slug>/` only hits
  `skins.ts` (quickstart S7).

## R7 · Distinguishability in Retro (drawing changes)

- Bloques Bravos: palette gains `marks` per piece index (`none` | `square` | `dot` | `band` |
  `hole`) and `ghost: { kind: "alpha"; alpha } | { kind: "outline"; color }`. `drawBlock` draws
  the mark; Clásico/Neón use `none` (nut keeps its existing hole) and `alpha 0.2`.
- La Culebrita: palette gains `goldenFrame?: string` (1-px frame around the golden fruit's cell)
  and `haloAlpha` (0 skips the halo). "Head off" on loss is just the `loseHead` colour.
- Cometa Loca: no shape change. The random CYAN/VIOLET choice (`engine.ts:256`) becomes an index
  0/1 into `pal.asteroids`, so palettes can map both to one colour.

## R8 · Glow and performance

- **Decision**: glow is a per-role `shadowBlur` number in the palette (0 = no shadow set). Neón
  glows only the roles listed in palettes.md; Bloques Bravos locked blocks stay at 0; La
  Culebrita's body glow requires drawing the body as one path and filling once (otherwise its
  glow stays 0).
- **Rationale**: `shadowBlur` is the main canvas cost; limiting it to few draws per frame keeps
  SC-006.

## R9 · Ladrillazo sprites

- **Decision**: keep the original sheet canvas from `loadSpritesheet` and derive per-skin sheets
  lazily, once, with `getImageData`/`putImageData` on an offscreen copy (same-origin asset, so no
  canvas taint); cache them in a `Map<SkinKey, HTMLCanvasElement>`. Neón: per-pixel saturation
  ×1.25 and lightness ×1.1 on opaque pixels; glow colour per brick row from the palette. Retro:
  map each opaque pixel's luminance to one of the 4 greys by 3 thresholds; keep alpha. If
  derivation throws, use the original sheet (spec edge case). Background: `clearRect` becomes
  `fillRect(pal.bg)` (`clasico` `#000000`), so the cabinet's black no longer matters.
- **Rationale**: exact colours, zero per-frame cost, no new assets, keeps explosions. `ctx.filter`
  per frame was rejected (cost, Safari support, cannot hit exactly 4 colours); drawn shapes were
  rejected (loses Petraheim's art). The licence allows derivatives (user, 2026-12-09); the credit
  line stays.
- **Timing**: derivation of an ~512×512 sheet is a few ms; doing it on first `setSkin` or at load
  for the initial skin keeps SC-007.

## R10 · Reduced motion

- No skin adds animation. Existing reduced-motion branches stay and read their colours from the
  palette (Cometa Loca `burstStill`, La Culebrita fixed flash with `winFlash`).

## R11 · Documentation and tooling

- New contract [contracts/skins.md](./contracts/skins.md) (engine contract v2.2 = 006 v2.1 +
  skins). Update the header comments of `lib/games/engine.ts` and `components/game/engines.ts`.
- `CLAUDE.md`: skins paragraph; contract reference v2.2.
- `.claude/skills/add-game/`: integration checklist gets a "skins.ts with clasico/neon/retro"
  item; `engine-contract-fit.md` gets a skins row.
- `.claude/agents/skin-designer.md`: audits against `contracts/skins.md` (it already prefers it
  when present); no change needed beyond confirming the path.

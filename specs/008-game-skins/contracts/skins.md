# Contract: Engine skins (engine contract v2.2)

Version 2.2 = [006 engine contract v2.1](../../006-la-culebrita-integration/contracts/engine.md)
plus the members below. Everything in v2.1 stays as it is. Applies to every engine registered in
`components/game/engines.ts`.

## Types (`lib/games/engine.ts`, types only)

```ts
export type SkinKey = "clasico" | "neon" | "retro";

export type EngineOptions = {
  /** Initial skin. Default "clasico". */
  skin?: SkinKey;
};

export type EngineHandle = {
  // …all v2.1 members…
  /** Swaps the active palette; shown from the next frame. Never changes game state. */
  setSkin(skin: SkinKey): void;
};
```

Factories: `create<Name>Engine(canvas, events, options?: EngineOptions)`. Ladrillazo extends it
with its existing `assetBase`.

## Palettes (`lib/games/<slug>/skins.ts`)

- Exports the engine's own `Palette` type and `SKINS: Record<SkinKey, Palette>`.
- A palette names every colour role and glow level the engine draws, plus any per-skin drawing
  hint (marks, ghost style, frames, sheet treatment). No colour literal lives in the engine's
  other files.
- `clasico` reproduces the pre-skins look exactly and is the default.
- `neon`: brighter values derived from the `app/globals.css` tokens; glow (`shadowBlur`, logical
  px) on the roles named in the feature's palettes.
- `retro`: ≤ 5 colours, every glow 0, flat fills, one flavour per game.
- Anything the player must tell apart stays distinguishable in every skin (shape, mark or frame
  when colour alone is not enough).
- Pure data: no imports with side effects, no DOM access.

## Behaviour

- `setSkin` may be called in any phase; the portal only calls it when no game is running
  (`start` and `over` screens). Same skin twice is a no-op.
- Sprite engines derive per-skin sheets once and cache them; if derivation fails they draw the
  original sheet. `retryAssets` keeps the active skin.
- Reduced-motion behaviour is identical in every skin, with that skin's colours.
- Skins never reach `onStats`, `onEnd`, scores or the backend.

## Portal side

- `EngineCanvasProps` gains `skin: SkinKey`. The wrapper passes it as `options.skin` at creation
  (read through a ref, so the engine is still created once) and calls `handle.setSkin(skin)` in
  an effect when it changes.
- `GameScreen` reads the skin with `useSkin(slug)` from `lib/skin.ts` and shows `SkinPicker` on
  the `start` and `over` overlays of engine games only.
- Browser memory: `localStorage["lm-skins"]` = JSON object `{ [slug]: SkinKey }`. Missing,
  invalid or unknown → `clasico`. Server snapshot `clasico`.
- UI labels: "Clásico", "Neón", "Retro"; group label "Aspecto".

## Adding a game

A new engine is complete only with `skins.ts` covering the three keys (the type enforces it) and
a retro flavour of its own. Run the `skin-designer` agent to audit and propose palettes.

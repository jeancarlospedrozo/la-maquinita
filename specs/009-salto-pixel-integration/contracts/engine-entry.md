# Contract: Salto Pixel under engine contract v2.2 (no contract change)

**Feature**: [../spec.md](../spec.md) · **Research**: [../research.md](../research.md)

The current contract stays `specs/006-la-culebrita-integration/contracts/engine.md` (v2.1) plus
`specs/008-game-skins/contracts/skins.md` (v2.2). This file only records Salto Pixel's place in
it; nothing else in the contract or in `GameScreen` changes.

## Shared types — `lib/games/engine.ts`

```ts
export type EngineKey =
  | "ladrillazo"
  | "bloques-bravos"
  | "la-culebrita"
  | "cometa-loca"
  | "salto-pixel";
```

Phases used: `idle → playing → won | lost`, with a 1-s final moment inside `playing` (as La
Culebrita and Cometa Loca). Stats sent: `score`, `lives`, `level` (level = stage 1–5). `onError`
is never fired (no assets).

## Factory — `lib/games/salto-pixel/index.ts`

```ts
export function createSaltoPixelEngine(
  canvas: HTMLCanvasElement,
  events: EngineEvents,
  options?: EngineOptions, // { skin?: SkinKey }, default "clasico"
): EngineHandle; // includes setSkin (v2.2)
export const CANVAS_WIDTH = 450;
export const CANVAS_HEIGHT = 600;
```

## Inputs

| Input   | Touch (registry `touch`) | Effect                       | Keyboard (owned by the engine)       |
| ------- | ------------------------ | ---------------------------- | ------------------------------------ |
| `left`  | hold                     | move left while held         | ← or A, held                         |
| `right` | hold                     | move right while held        | → or D, held                         |
| `a`     | press                    | extra jump (once per flight) | Space, pressed (no repeat)           |
| —       | —                        | window `blur` / `pause()`    | clear every held key and touch input |

`up`, `down` and `b` are not used: the pad shows ◀ ▶ and A only. Owned by `GameScreen`
(unchanged): P / Escape (pause), Enter/Space on "PRESS START", initials entry,
`visibilitychange` / leaving fullscreen → pause, `SkinPicker` on the start and end overlays.

## Registry entry — `components/game/engines.ts`

| Field          | `salto-pixel`                                                |
| -------------- | ------------------------------------------------------------ |
| `Canvas`       | `SaltoPixelCanvas` (450×600, `dynamic(..., { ssr: false })`) |
| `credit`       | —                                                            |
| `mobileAspect` | `"3/4"`                                                      |
| `stats`        | `["lives", "level"]`                                         |
| `sound`        | `false`                                                      |
| `touch`        | `{ left: "hold", right: "hold", a: "press" }`                |
| `aLabel`       | "A · salto extra"                                            |
| `Notice`       | —                                                            |

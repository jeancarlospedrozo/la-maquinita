# Contract: Cometa Loca under engine contract v2.1 (no contract change)

**Feature**: [../spec.md](../spec.md) · **Research**: [../research.md](../research.md)

The current contract stays `specs/006-la-culebrita-integration/contracts/engine.md` (v2.1). This
file only records Cometa Loca's place in it; nothing else in the contract or in `GameScreen`
changes.

## Shared types — `lib/games/engine.ts`

```ts
export type EngineKey =
  "ladrillazo" | "bloques-bravos" | "la-culebrita" | "cometa-loca";
```

Phases used: `idle → playing → won | lost`, with a 1-s final moment inside `playing` (as La
Culebrita). Stats sent: `score`, `lives`, `level`. `onError` is never fired (no assets).

## Factory — `lib/games/cometa-loca/index.ts`

```ts
export function createCometaLocaEngine(
  canvas: HTMLCanvasElement,
  events: EngineEvents,
): EngineHandle;
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;
```

## Inputs

| Input   | Touch (registry `touch`) | Effect                                   | Keyboard (owned by the engine)       |
| ------- | ------------------------ | ---------------------------------------- | ------------------------------------ |
| `left`  | hold                     | move left while held                     | ← or A, held                         |
| `right` | hold                     | move right while held                    | → or D, held                         |
| `up`    | hold                     | move up while held                       | ↑ or W, held                         |
| `down`  | hold                     | move down while held                     | ↓ or S, held                         |
| `a`     | hold                     | auto-fire while held (160 ms, ≤ 4 shots) | Space, held                          |
| `b`     | press                    | shield (only with a full gauge)          | X, pressed (no repeat)               |
| —       | —                        | window `blur` / `pause()`                | clear every held key and touch input |

Owned by `GameScreen` (unchanged): P / Escape (pause), Enter/Space on "PRESS START", initials
entry, `visibilitychange` / leaving fullscreen → pause.

## Registry entry — `components/game/engines.ts`

| Field          | `cometa-loca`                                                                      |
| -------------- | ---------------------------------------------------------------------------------- |
| `Canvas`       | `CometaLocaCanvas` (800×600, `dynamic(..., { ssr: false })`)                       |
| `credit`       | —                                                                                  |
| `mobileAspect` | `"4/3"`                                                                            |
| `stats`        | `["lives", "level"]`                                                               |
| `sound`        | `false`                                                                            |
| `touch`        | `{ up: "hold", down: "hold", left: "hold", right: "hold", a: "hold", b: "press" }` |
| `aLabel`       | "A · disparar"                                                                     |
| `Notice`       | —                                                                                  |

B keeps the fixed label "B · escudo" from `GameScreen`, which matches its effect.

# Contract: Game engine ↔ play screen (v2.1)

**Feature**: [../spec.md](../spec.md) · **Research**: [../research.md](../research.md)

Supersedes `specs/005-bloques-bravos-integration/contracts/engine.md` (v2), which superseded
002's v1. Changes from v2:

- `EngineKey` gains `"la-culebrita"`.
- The touch pad's **A** button honours `touch.a`: `"press"` (Ladrillazo, Bloques Bravos) behaves
  exactly as in v2; `"hold"` (La Culebrita) sends `hold("a", true/false)` while playing. A tap on
  A at "PRESS START" starts the game in both modes.
- An engine may keep the phase `"playing"` during a short end animation before it enters
  `won`/`lost` and fires `onEnd` (La Culebrita's 1-s final moment).

Ladrillazo and Bloques Bravos behave exactly as under v2.

## Shared types — `lib/games/engine.ts`

Framework-free, no imports, no side effects. Engines import from here; `lib/data.ts` imports
`EngineKey` (type only).

```ts
export type EngineKey = "ladrillazo" | "bloques-bravos" | "la-culebrita";

export type EngineInput = "left" | "right" | "up" | "down" | "a" | "b";

export type EnginePhase =
  "idle" | "serving" | "playing" | "levelComplete" | "won" | "lost";
// Common to every engine: idle, playing, won/lost. Ladrillazo adds serving, levelComplete.
// Bloques Bravos uses idle → playing → lost only. La Culebrita: idle → playing → won | lost.

export type EngineStats = {
  score: number;
  lives?: number;
  level?: number;
  lines?: number;
};

export type EngineEvents = {
  onProgress(loaded: number, total: number): void; // total ≥ 1
  onReady(): void; // phase "idle"
  onError(reason: "sprites"): void; // only engines with images; never fired by Bloques Bravos
  onStats(stats: EngineStats): void;
  onPhase(phase: EnginePhase): void;
  onEnd(result: { score: number; won: boolean }): void; // once per session
};

export type EngineHandle = {
  start(): void; // idle → first play phase, fresh session. No-op before onReady.
  restart(): void; // any → fresh session; clears pause and held inputs.
  pause(): void; // freeze updates; held inputs cleared.
  resume(): void; // unfreeze; the paused interval is never simulated.
  press(input: EngineInput): void; // one tap; ignored if unused or not active
  hold(input: EngineInput, down: boolean): void; // touch hold start/end
  setMuted(muted: boolean): void; // no-op for silent engines
  retryAssets(): void; // after onError; no-op without assets
  destroy(): void; // cancel loop, remove listeners, stop sounds. Idempotent.
};
```

Rules (unchanged from v1):

- Factory `create<Name>Engine(canvas, events, options?)` runs only in the browser (inside an
  effect); importing the module has no side effects.
- `onStats` fires right after `start()`/`restart()` and then only when a value changes; it
  carries exactly the stats the engine declares in the registry.
- `onEnd` fires exactly once per session; no `onStats` after it until `restart()`.
- An engine MAY play a short end animation (no text) while still in `"playing"` before entering
  `won`/`lost` and firing `onEnd`. During it, inputs are ignored and the score cannot change;
  `pause()` freezes it; `restart()` discards it and the ended session fires no `onEnd`.
- No event fires after `destroy()`.
- The engine draws no text.
- A game key whose event `timeStamp` is not later than the last `start()`/`restart()`/phase
  change is ignored (the key that starts the game never triggers an in-game action).

## Inputs per engine

| Input   | Ladrillazo                 | Bloques Bravos                                  | La Culebrita                     |
| ------- | -------------------------- | ----------------------------------------------- | -------------------------------- |
| `left`  | hold: paddle left          | hold: move left, repeat 50 ms after 170 ms      | press: turn left (queued, max 2) |
| `right` | hold: paddle right         | hold: move right, repeat 50 ms after 170 ms     | press: turn right                |
| `up`    | —                          | press: rotate clockwise (kicks 0, −1, 1, −2, 2) | press: turn up                   |
| `down`  | —                          | hold: soft drop (+1/row), repeat every 50 ms    | press: turn down                 |
| `a`     | press: launch / next level | press: hard drop (+2/row)                       | hold: accelerate (step time ÷ 2) |
| `b`     | —                          | —                                               | —                                |

Keyboard owned by each engine (active only when started, not paused, in a play phase):

| Key              | Ladrillazo                      | Bloques Bravos                   | La Culebrita                          |
| ---------------- | ------------------------------- | -------------------------------- | ------------------------------------- |
| ← → / A D (held) | move paddle 600 px/s            | ← →: move one column (OS repeat) | ← → ↑ ↓ and W A S D: turn (no repeat) |
| ↓                | —                               | soft drop (OS repeat)            | (turn, above)                         |
| ↑ / X            | —                               | rotate (no repeat)               | (turn, above); X unused               |
| Space            | `press("a")` (no repeat)        | hard drop (no repeat)            | held: accelerate; `keyup` stops       |
| pointer          | move paddle; tap/click = launch | — (no pointer input)             | — (no pointer input)                  |
| window `blur`    | clear held                      | clear held                       | stop accelerating, clear queued turns |

Owned by `GameScreen` (unchanged): P / Escape (pause), Enter/Space on "PRESS START", initials
entry keys, `visibilitychange` / window `blur` / leaving fullscreen → pause.

## Registry — `components/game/engines.ts` (`"use client"`)

```ts
export type EngineCanvasProps = {
  events: EngineEvents;
  onHandle(handle: EngineHandle | null): void; // null on unmount
};

export type EngineNoticeProps = {
  phase: EnginePhase;
  stats: EngineStats;
  onPress(input: EngineInput): void;
};

export type EngineDef = {
  Canvas: ComponentType<EngineCanvasProps>; // next/dynamic, ssr: false
  credit?: string; // shown under the game area
  mobileAspect: "4/3" | "3/4"; // desktop is always 4:3
  stats: ("lives" | "lines" | "level")[]; // HUD boxes after the score, in order
  sound: boolean; // false hides "Sonido"
  touch: Partial<Record<EngineInput, "hold" | "press">>; // pad buttons shown
  aLabel: string; // ARIA label of A
  Notice?: ComponentType<EngineNoticeProps>; // rendered while playing
};

export const engines: Record<EngineKey, EngineDef>;
```

| Field          | `ladrillazo`                                  | `bloques-bravos`                                                         | `la-culebrita`                                                             |
| -------------- | --------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `Canvas`       | `LadrillazoCanvas` (800×600)                  | `BloquesBravosCanvas` (450×600)                                          | `LaCulebritaCanvas` (800×600)                                              |
| `credit`       | "Gráficos: Petraheim"                         | —                                                                        | —                                                                          |
| `mobileAspect` | `"4/3"`                                       | `"3/4"`                                                                  | `"4/3"`                                                                    |
| `stats`        | `["lives", "level"]`                          | `["lines", "level"]`                                                     | `["level"]`                                                                |
| `sound`        | `true`                                        | `false`                                                                  | `false`                                                                    |
| `touch`        | `{ left: "hold", right: "hold", a: "press" }` | `{ left: "hold", right: "hold", up: "press", down: "hold", a: "press" }` | `{ up: "press", down: "press", left: "press", right: "press", a: "hold" }` |
| `aLabel`       | "A · lanzar"                                  | "A · caída instantánea"                                                  | "A · acelerar"                                                             |
| `Notice`       | `LadrillazoNotice` (serving, levelComplete)   | —                                                                        | —                                                                          |

## GameScreen behaviour driven by the registry

- Screen: `lg:aspect-[4/3]` always; mobile class from `mobileAspect` via a literal class map;
  fullscreen width formula matches the active aspect.
- HUD: score always; then one box per `stats` entry (desktop "VIDAS" / "LÍNEAS" / "NIVEL";
  mobile hearts / `LN nnn` / `LV nn`). Demo games: `["lives", "level"]`.
- Sound buttons rendered only when `sound` is true (demo games: true).
- Touch pad: engine games show exactly the `touch` keys; `"hold"` → `hold(i, true)` on
  `pointerdown`, `hold(i, false)` on `pointerup`/`pointercancel`/`pointerleave`; `"press"` →
  `press(i)` on click. **A** is always shown: a click on "PRESS START" starts the game; while
  playing it follows `touch.a` like the other buttons (`"press"` → `press("a")` on click, as in
  v2; `"hold"` → `hold("a", …)` on pointer down/up/cancel/leave). Demo games keep
  `controls.pad`.
- `Notice` rendered over the game while `state === "playing"`.
- End screens, record qualification and saving: unchanged (`won` false → "GAME OVER").

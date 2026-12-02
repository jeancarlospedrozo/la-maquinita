# Engine contract fit

The contract in `specs/002-arkanoid-integration/contracts/engine.md` was written for
Ladrillazo. Before planning, check whether the new game fits it as-is. Always compare against
the **current code** (`lib/games/ladrillazo/index.ts`, `components/game/engines.ts`,
`components/game/GameScreen.tsx`): a previous integration may already have generalized it.

## Fit test

The game fits the current contract only if every answer is "yes":

| #   | Question                                                                                                  | Ladrillazo                       |
| --- | --------------------------------------------------------------------------------------------------------- | -------------------------------- |
| 1   | Touch input is only a held horizontal direction (`setDirection(-1\|0\|1)`) plus one button (`action()`)?  | ◀ ▶ + A                          |
| 2   | Its states map to `idle / serving / playing / levelComplete / won / lost`, with `action()` meaning launch or continue? | yes                              |
| 3   | Its HUD stats are exactly score, lives and level?                                                         | yes                              |
| 4   | Its field is landscape 4:3 (the engine slot is `aspect-[4/3]` on mobile and desktop)?                     | 800×600                          |
| 5   | Only one asset group can fail (`onError("sprites")`), and sounds never error?                             | sprite sheet                     |
| 6   | The in-game notices are "press to launch" and "level N complete" (`EngineNotice`)?                        | yes                              |

Any "no" means the feature starts by generalizing the contract.

## Generalization recipe

Goal: make `GameScreen` and the contract generic **while Ladrillazo behaves exactly as
before** (its quickstart scenarios from 002 must still pass). Do it in the first tasks of the
feature, before porting the new engine.

1. **Shared types**: move `EnginePhase`, `EngineStats`, `EngineEvents`, `EngineHandle` out of
   `lib/games/ladrillazo/index.ts` into a shared module (e.g. `lib/games/engine.ts`, still
   framework-free). Ladrillazo re-exports or imports them.
2. **Inputs**: replace or complement `setDirection` + `action` with named commands, e.g.
   `press(input: EngineInput)` and `hold(input: EngineInput, down: boolean)`, where
   `EngineInput` is a small union (`"left" | "right" | "up" | "down" | "a" | "b"`). Each
   registry entry declares which pad buttons it uses and whether each one is held or pressed.
   `TouchControls` renders and wires only those. Ladrillazo maps ◀ ▶ to hold left/right and A
   to `action()`.
3. **Aspect**: add `aspect` (e.g. `"4/3"`, `"1/2"`) to the registry entry and derive the slot
   classes at `GameScreen.tsx` (the `aspect-[4/3]` branch for engines) and the fullscreen width
   formula from it. Tailwind needs literal class names: map each allowed aspect to a full class
   string, don't build it by concatenation.
4. **Stats**: make `lives` and `level` optional and allow extra named stats if the game needs
   them (e.g. `lines`). The HUD hides absent ones; demo mode keeps today's HUD.
5. **Phases and notices**: keep the common phases (`idle`, `playing`, `won`, `lost`) and let
   engine-specific ones live in the engine. Move `EngineNotice` behind the registry (a
   per-engine `Notice` component or a phase → Spanish text map), so `GameScreen` doesn't
   hard-code Ladrillazo's texts.
6. **Errors**: widen `onError(reason)` to the asset groups the engine really has, with a Spanish
   message per reason.
7. **Docs**: the feature's `contracts/engine.md` documents the new contract in full (it
   supersedes 002's); `CLAUDE.md` points to it.

Keep the change as small as the new game needs: only generalize the rows of the fit test that
failed.

## Worked example: `references/tetris/`

From its `CLAUDE.md`: 300×600 board (10×20 cells of 30 px), next-piece preview canvas, HUD with
score/lines/level, overlay for PAUSE and GAME OVER, keyboard only, endless, scoring
`LINE_SCORES = [0, 100, 300, 500, 800] × level`, soft drop +1/row, hard drop +2/cell.

| #   | Result | Why                                                                                       |
| --- | ------ | ----------------------------------------------------------------------------------------- |
| 1   | no     | needs left/right (held, repeat), rotate, soft drop (held) and hard drop (pressed)          |
| 2   | no     | no serve or level-complete pause: `idle → playing → lost`; never `won`                    |
| 3   | no     | stats are score, lines, level; no lives                                                    |
| 4   | no     | portrait 1:2 field                                                                         |
| 5   | yes    | no images (drawn blocks), so nothing can fail; `onError` is never fired                    |
| 6   | no     | no launch notice; the next-piece preview must be drawn by the engine or shown by the portal |

Consequences for the spec:

- Generalize inputs (◀ ▶ hold, ▲ rotate, ▼ soft drop hold, A hard drop), aspect (`1/2`),
  stats (lines instead of lives) and notices (none).
- Next-piece preview: draw it inside the engine canvas (no text) or expose it through an event
  and render it as a portal panel; decide in the plan.
- The game is endless: `max_score` needs an agreed cap with written reasoning, and
  `score_step` is 1 (soft drop adds single points).
- Its PAUSE/GAME OVER overlay and HUD spans are replaced by the portal's own; its own P key
  handler is dropped (pause belongs to `GameScreen`), and its theme toggle (T) is out of scope
  unless the user wants it.

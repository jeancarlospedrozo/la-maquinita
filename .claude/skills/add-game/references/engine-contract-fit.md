# Engine contract fit

The current contract is v2.2: `specs/006-la-culebrita-integration/contracts/engine.md` (v2.1,
which supersedes 005's v2 and 002's v1) plus the skins in
`specs/008-game-skins/contracts/skins.md` (`options.skin`, `setSkin`, one `skins.ts` per engine
with `clasico`/`neon`/`retro`). A later feature may have replaced them: always use the
highest-numbered `specs/*/contracts/engine.md` and `specs/*/contracts/skins.md`, and compare
against the **current code**
(`lib/games/engine.ts`, `components/game/engines.ts`, `components/game/GameScreen.tsx`). The
code wins over any doc.

## Fit test

The game fits the current contract only if every answer is "yes":

| #   | Question                                                                                                                                                                                                 | Already done by                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 1   | Every touch input is one of `EngineInput` (`left`, `right`, `up`, `down`, `a`, `b`), each sent either held (`hold(input, down)`) or pressed (`press(input)`), declared in the registry's `touch` map?     | all engines                                         |
| 2   | If it uses B, does the fixed label "B · escudo" in `GameScreen.tsx` fit (the registry has `aLabel` but no `bLabel`)?                                                                                       | Cometa Loca (B · escudo)                            |
| 3   | Its phases map to `EnginePhase` (`idle`, `playing`, `won`, `lost`, plus `serving`/`levelComplete` if needed)? A short text-free final moment may stay inside `playing` before `won`/`lost`.              | La Culebrita (final moment), Ladrillazo (serving)   |
| 4   | Its HUD stats after the score are a subset of `lives`, `lines`, `level`, in any order?                                                                                                                   | Ladrillazo, Cometa Loca, Salto Pixel (lives, level); Bloques Bravos (lines, level) |
| 5   | Its mobile field is `4/3` or `3/4` (`mobileAspect`), and it also plays well in the 4:3 desktop slot?                                                                                                     | Bloques Bravos, Salto Pixel (3/4)                   |
| 6   | Only one asset group can fail (`onError("sprites")`), sounds never error, or it has no assets at all?                                                                                                     | Ladrillazo (sprites), the others (no assets)        |
| 7   | Its in-game notices fit an optional per-engine `Notice` component (Spanish text, rendered while playing), or it needs none? The engine itself draws no text.                                           | Ladrillazo (`LadrillazoNotice`)                     |
| 8   | Every colour it draws can come from a palette in `lib/games/<slug>/skins.ts`, with the three skins `clasico`, `neon` and `retro` (≤ 5 colours, no glow, its own flavour), swapped by `setSkin` without reloading? | all five engines (sprites: Ladrillazo recolours its sheet at load) |

Any "no" means the feature starts by generalizing the contract.

## Generalization recipe

Goal: extend `GameScreen` and the contract **while every existing engine behaves exactly as
before** (their quickstart scenarios must still pass). Do it in the first tasks of the feature,
before porting the new engine. Only generalize the rows of the fit test that failed.

- **New input** (row 1): add it to `EngineInput` and teach `TouchControls`/`GameScreen` to
  render and wire it; existing `touch` maps stay unchanged.
- **B label** (row 2): add an optional `bLabel` to `EngineDef`, defaulting to today's
  "B · escudo" for demo games.
- **New phase** (row 3): add it to `EnginePhase` only if the portal must react to it (overlay,
  pause rules); otherwise keep it inside the engine.
- **New stat** (row 4): add it to `EngineStats` (optional) and to the `stats` union, with its
  Spanish HUD label; demo mode keeps today's HUD.
- **New aspect** (row 5): add it to `mobileAspect` and map it to a full literal Tailwind class
  string in `GameScreen.tsx` (never build class names by concatenation), plus the fullscreen
  width formula.
- **New asset group** (row 6): widen `onError(reason)` with a Spanish message per reason.
- **Notices** (row 7): a new `Notice` component per engine; never hard-code a game's text in
  `GameScreen`.
- **Docs**: the feature's `contracts/engine.md` documents the new contract in full (it
  supersedes the previous one), and `CLAUDE.md` points to it.

## Worked example: La Culebrita (006)

The v2 contract from 005 failed only one row: the A button was always `press`, and the snake
needed A held to accelerate. 006 added `touch.a: "hold"` (v2.1) and nothing else. Its other
needs already fit: inputs pressed on the pad (row 1), `idle → playing → won | lost` with a 1-s
final moment inside `playing` (row 3), only `level` after the score (row 4), `4/3` (row 5), no
assets (row 6), no notice (row 7).

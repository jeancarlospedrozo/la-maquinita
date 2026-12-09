# Data Model: Game Skins

All client-side; no database change.

## SkinKey

`"clasico" | "neon" | "retro"` (`lib/games/engine.ts`). Default `clasico`.

| Key       | UI label | Meaning                                |
| --------- | -------- | -------------------------------------- |
| `clasico` | Clásico  | Pre-skins look, pixel-identical        |
| `neon`    | Neón     | Brighter, glow on listed roles         |
| `retro`   | Retro    | ≤ 5 colours, no glow, own flavour/game |

Constants in `lib/skin.ts`: `SKINS` (ordered as above), `DEFAULT_SKIN`, `SKIN_LABELS`,
`isSkinKey(v): v is SkinKey`.

## Skin choice (browser)

- Key `lm-skins` in `localStorage`; value JSON object `{ [slug: string]: SkinKey }`.
- Read rules: absent, unparseable, not a plain object → `{}`; entry not a `SkinKey` → ignored;
  slug with no entry → `clasico`.
- Write: merge `{ [slug]: skin }`, write back; failure swallowed, in-memory cache still updated.
- Read only on the client (`useSyncExternalStore`, server snapshot `clasico`).

## Palette (per engine, `lib/games/<slug>/skins.ts`)

Role names per engine (values in [palettes.md](./palettes.md)):

- **bloques-bravos**: `boardBg`, `sideBg`, `grid`, `pieces[1..8]` (I, O, T, S, Z, J, L, nut),
  `marks[1..8]` (`none|square|dot|band|hole`), `markColor`, `highlight` (colour or null),
  `nutRecess`, `ghost` (`{kind:"alpha",alpha}` | `{kind:"outline",color}`), `glowActive`,
  `glowLocked`.
- **la-culebrita**: `bg`, `grid`, `body`, `head`, `fruit`, `leaf`, `fruitShade`, `golden`,
  `goldenFrame` (colour or null), `white`, `pupil`, `highlight` (or null), `haloAlpha`,
  `winFlash`, `loseHead`, glows `head`, `body`, `fruit`, `golden`, `winFlash`, `loseHead`.
- **cometa-loca**: `bg`, `stars[3]` (`{color, alpha}`), `ship`, `flame`, `asteroids[2]`,
  `asteroidFillAlpha`, `crackAlpha`, `scrap`, `scrapHole`, `shot`, `shield`, `shieldFillAlpha`,
  `multOn`, `gaugeOn`, `off`, `burst`, `burstStill`, `winFlash[2]`, plus a glow per drawn role.
- **ladrillazo**: `bg`, `sheet` (`{kind:"original"}` | `{kind:"boost",sat,light}` |
  `{kind:"quantize",shades:[4]}`), `rowGlow` per brick colour key, `paddleGlow`, `ballGlow`
  (each `{blur,color}`, blur 0 = none).

Invariants: `SKINS.clasico` equals the removed constants; every `retro` palette uses ≤ 5 distinct
colours and all glows 0.

## Screen state (GameScreen, unchanged machine)

`loading → start → playing ⇄ pause → over | record` (+ `error`). The picker is visible in `start`
and `over` for engine games; `setSkin` is called on change. Choosing a skin does not change the
state.

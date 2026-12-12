# Data Model: Salto Pixel Integration

**Feature**: [spec.md](./spec.md) · **Research**: [research.md](./research.md)

## 1. Leaderboard limits (Supabase `leaderboard_games`)

| slug          | max_score | score_step |
| ------------- | --------- | ---------- |
| `salto-pixel` | 11250     | 10         |

**Derivation of `max_score`** (sum of every scoring event; counts per stage are fixed and the game
ends at the goal screen):

| Source                    | Count               | Points each | Total      |
| ------------------------- | ------------------- | ----------- | ---------- |
| Platforms (first landing) | 5 stages × 40 = 200 | 10          | 2 000      |
| Coins                     | 5 stages × 10 = 50  | 50          | 2 500      |
| Stage bonus               | stages 1…5          | 250 × n     | 3 750      |
| Remaining lives at a win  | ≤ 3                 | 1 000       | 3 000      |
| **Total**                 |                     |             | **11 250** |

The starting platform and the rescue platform are extra platforms outside the 200 and never
score, so falls cannot raise the total. Landing on all 200 platforms is practically impossible
(springs skip several, fragile ones vanish), so real games stay well below the cap, but no game
can exceed it. Every increment (10, 50, 250 × n, 1 000) is a multiple of 10 → `score_step` 10.
`submit_score` rejects scores above 11 250 or not multiples of 10 (`invalid_score`); cheating
below the cap is the accepted risk (004).

Migration (new file, never edit an existing one):

```sql
-- Salto Pixel (feature 009): cota 11.250 = plataformas 5 × 40 × 10 (2.000) + monedas 5 × 10 × 50
-- (2.500) + bonus de tramo 250 × (1+…+5) (3.750) + 3 vidas × 1.000 (3.000). Las plataformas de
-- salida y de rescate no puntúan. Paso 10: todos los incrementos son múltiplos de 10.
insert into public.leaderboard_games (slug, max_score, score_step)
values ('salto-pixel', 11250, 10);
```

Invariant after the change: `select slug from leaderboard_games` = `ladrillazo`,
`bloques-bravos`, `la-culebrita`, `cometa-loca`, `salto-pixel` = the games with `engine` in
`lib/data.ts`.

## 2. Catalog (`lib/data.ts`)

**Game `salto-pixel`** (existing entry, upgraded):

| Field           | Value                                                                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `engine`        | `"salto-pixel"` (new)                                                                                                                                                                                                                                        |
| `record`        | `"8.640"` (was "98.420"; ≤ 11 250, multiple of 10) + `TODO` comment                                                                                                                                                                                          |
| `duration`      | `"< 3 min"` (was "3–10 min")                                                                                                                                                                                                                                 |
| `description`   | "Un pixel perdido intenta volver a su pantalla. Rebota solo de plataforma en plataforma: unas se desmoronan, otras son resortes, y hay monedas escondidas en cada rincón. Sube cinco tramos con tres vidas; si caes por debajo de la pantalla, pierdes una." |
| `controls`      | see below (new)                                                                                                                                                                                                                                              |
| everything else | unchanged (name, Plataformas, badge NUEVO, Fácil, 1 jugador, rating, votes, plays, popularity, releasedAt, tagline)                                                                                                                                          |

`controls`:

```ts
{
  desktop: [
    { keys: ["←", "→", "A", "D"], label: "Moverse (mantener)" },
    { keys: ["ESPACIO"], label: "Salto extra (uno en el aire)" },
    { keys: ["P"], label: "Pausa" },
  ],
  hud: ["← → · A D mover", "ESPACIO salto extra", "P pausa"],
  touch: "Táctil: ◀ ▶ para moverte, A para el salto extra.",
  tip: "Consejo: las plataformas que se desmoronan solo aguantan un rebote.",
  pad: { vertical: false, b: false },
}
```

No other sample content changes: `top5` has no Salto Pixel row; `achievements` stay as they are.

## 3. Game model (engine state, `lib/games/salto-pixel/`)

| Entity      | Fields                                                                                             | Rules                                                                                   |
| ----------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Session     | phase (`idle`/`playing`/`won`/`lost`), paused, score, lives (3→0), level n (1–5), camBottom        | `idle → playing → won \| lost`; restart → fresh session with new positions              |
| Pixel       | x (wraps 0–450), h (bottom altitude), vy, dir (−1/0/1), extraJumpUsed, squashLeft ms               | 24 × 24; 300 px/s horizontal; gravity 1 500; bounce 670; spring 950; fall cap 900       |
| Platform    | kind (`normal`/`spring`/`fragile`/`moving`/`start`/`rescue`), x, top h, w, vx, stage, scored       | solid from above only; `start`/`rescue` never score; `fragile` removed after one bounce |
| Coin        | x, h, stage                                                                                        | 10 per stage above static platforms (not platform 40), 50–110 above its top; +50        |
| Stage       | n, platforms (40), coins (10), top h (border, stages 1–4), gap range, moving speed, auto-rise rate | counts and parameters in the table below; bonus 250 × n once when the pixel crosses top |
| Rescue      | platform, leftMs (2 000)                                                                           | centred, top `camBottom + 70`; view does not auto-rise while it exists                  |
| Goal screen | x (centred), bottom h (stage 5 platform 40 top + 90), 128 × 88                                     | overlap → +1 250 + 1 000 × lives, won final moment                                      |
| Ending      | won, leftMs (1 000)                                                                                | world frozen; then final stats, phase, `onEnd` once                                     |

Per-stage parameters (platforms 1 and 40 of each stage are normal; never two fragile in a row):

| Stage | normal | spring | fragile | moving | platform w | gap (px) | moving (px/s) | auto-rise (px/s) |
| ----- | ------ | ------ | ------- | ------ | ---------- | -------- | ------------- | ---------------- |
| 1     | 37     | 3      | 0       | 0      | 72         | 40–90    | —             | 0                |
| 2     | 29     | 3      | 4       | 4      | 68         | 45–100   | 50            | 0                |
| 3     | 23     | 3      | 7       | 7      | 64         | 50–110   | 60            | 0                |
| 4     | 18     | 2      | 10      | 10     | 60         | 55–115   | 70            | 40               |
| 5     | 14     | 2      | 12      | 12     | 56         | 60–120   | 80            | 60               |

Stats sent to the portal: `{ score, lives, level }` (level = stage).

## 4. Palettes (`skins.ts`)

Glow is `shadowBlur` in logical px (0 = none). Clásico and Neón mirror the `app/globals.css`
tokens and the shared Neón set of `specs/008-game-skins/palettes.md`. Retro is a four-colour CGA
monitor, flat, glow 0.

| Role                         | Clásico (hex · glow)       | Neón (hex · glow)          | Retro                               |
| ---------------------------- | -------------------------- | -------------------------- | ----------------------------------- |
| background                   | `#0B0B1A`                  | `#05050D`                  | `#000000`                           |
| dots (alpha per layer)       | `#2A2347` 0.5 / 0.7 / 1    | `#3A2F6B` 0.6 / 0.8 / 1    | `#55FFFF` 1 / 1 / 1 (one layer)     |
| pixel                        | `#FF2E88` · 12             | `#FF3A9D` · 18             | `#FF55FF`                           |
| eye / pupil                  | `#FFFFFF` / `#0B0B1A`      | `#FFFFFF` / `#05050D`      | `#FFFFFF` / `#000000`               |
| normal platform              | `#00E5FF` · 6              | `#2EF6FF` · 12             | `#55FFFF`                           |
| moving platform (+ chevrons) | `#39FF14` · 6              | `#66FF33` · 12             | `#55FFFF` + chevrons `#000000`      |
| fragile platform / cracks    | `#A59FC7` · 0 / `#0B0B1A`  | `#C3B8FF` · 6 / `#05050D`  | `#FFFFFF` / `#000000`               |
| spring bar / coil            | `#00E5FF` / `#FFD60A` · 6  | `#2EF6FF` / `#FFE433` · 10 | `#55FFFF` / `#FF55FF`               |
| rescue platform (outline)    | `#F2F0FF` · 0              | `#FFFFFF` · 10             | `#FFFFFF` (dashed outline)          |
| rescue alpha, reduced motion | 0.5                        | 0.5                        | 1 (dashed outline already marks it) |
| coin / shine                 | `#FFD60A` · 8 / `#FFFFFF`  | `#FFE433` · 14 / `#FFFFFF` | `#FFFFFF` / `#000000`               |
| stage border (dashed)        | `#2A2347`                  | `#3A2F6B`                  | `#FF55FF`                           |
| monitor frame                | `#A59FC7` · 0              | `#C3B8FF` · 8              | `#FFFFFF`                           |
| screen off / on              | `#06060F` / `#00E5FF` · 16 | `#020208` / `#2EF6FF` · 24 | `#000000` / `#55FFFF`               |
| loss (pixel tint, X eyes)    | `#FF3B3B` · 10             | `#FF4D4D` · 16             | `#FF55FF` with X eyes `#FFFFFF`     |

Checks: pixel pink vs normal cyan platform and lime moving platform differ in hue and shape (a
square with eyes vs bars). Fragile platforms are violet in Clásico/Neón and white with black
notches in Retro; moving ones carry chevrons in every skin, so Retro tells all kinds apart by mark
(normal plain, moving chevrons, fragile notches + white, spring coil). Retro coins are white
circles vs white fragile bars (shape). Retro pixel and coil share magenta but differ in shape
(square with eyes vs zig-zag on a bar). Retro uses exactly 4 colours.

# Data Model: Cometa Loca Integration

**Feature**: [spec.md](./spec.md) · **Research**: [research.md](./research.md)

## 1. Leaderboard limits (Supabase `leaderboard_games`)

| slug          | max_score | score_step |
| ------------- | --------- | ---------- |
| `cometa-loca` | 17550     | 10         |

**Derivation of `max_score` (strict upper bound)**. Counts per wave are fixed and the game ends
after wave 6:

| Source                   | Count                                      | Max points each | Total      |
| ------------------------ | ------------------------------------------ | --------------- | ---------- |
| Asteroids                | Σ(9 + 3n), n = 1…6 = 117 → 39 of each size | (10/20/30) × 5  | 11 700     |
| Scrap                    | Σ(4 + n), n = 1…6 = 45                     | 10 × 5          | 2 250      |
| Wave bonus               | waves 1…6                                  | 100 × n         | 2 100      |
| Remaining lives at a win | ≤ 3                                        | 500             | 1 500      |
| **Total**                |                                            |                 | **17 550** |

Asteroids broken by the shield or by hitting the ship, and objects leaving the bottom, add
nothing. The bound is not reachable in play (the first pieces are worth ×1) but no game can
exceed it. Every increment (10/20/30 × m, 10 × m, 100 × n, 500) is a multiple of 10 →
`score_step` 10. `submit_score` rejects scores above 17 550 or not multiples of 10
(`invalid_score`); cheating below the cap is the accepted risk (004).

Migration (new file, never edit an existing one):

```sql
-- Cometa Loca (feature 007): cota exacta 17.550 = asteroides 39 por tamaño × (10+20+30) × 5
-- (11.700) + chatarra 45 × 10 × 5 (2.250) + bonus de olas 100 × (1+…+6) (2.100) + 3 vidas × 500
-- (1.500). Paso 10: todos los incrementos son múltiplos de 10.
insert into public.leaderboard_games (slug, max_score, score_step)
values ('cometa-loca', 17550, 10);
```

Invariant after the change: `select slug from leaderboard_games` = `ladrillazo`,
`bloques-bravos`, `la-culebrita`, `cometa-loca` = the games with `engine` in `lib/data.ts`.

## 2. Catalog (`lib/data.ts`)

**Game `cometa-loca`** (existing entry, upgraded):

| Field           | Value                                                                                                                                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `engine`        | `"cometa-loca"` (new)                                                                                                                                                                                                                            |
| `record`        | `"12.480"` (new; ≤ 17 550, multiple of 10) + `TODO` comment                                                                                                                                                                                      |
| `description`   | "Un cometa se partió en mil pedazos y todos vienen hacia tu nave. Cada ola acelera el ritmo; cada fragmento de chatarra recogido sube el multiplicador y carga el escudo. Pierdes una vida por impacto: tienes tres. Aguanta seis olas y ganas." |
| `controls`      | see below (new)                                                                                                                                                                                                                                  |
| everything else | unchanged (name, category Shooter, badge HOT, Media, 1 jugador, "< 3 min", taglines, stats)                                                                                                                                                      |

`controls`:

```ts
{
  desktop: [
    { keys: ["←", "↑", "↓", "→"], label: "Mover la nave (o W A S D)" },
    { keys: ["ESPACIO"], label: "Disparar (mantener)" },
    { keys: ["X", "P"], label: "Escudo · Pausa" },
  ],
  hud: ["← ↑ ↓ → · WASD mover", "ESPACIO disparar", "X escudo · P pausa"],
  touch: "Táctil: cruceta para mover, mantén A para disparar, B escudo.",
  tip: "Consejo: el escudo (X) se recarga recogiendo chatarra.",
  pad: { vertical: true, b: true },
}
```

**`top5`** (sample, order after the change): luzbel.exe · Robo Rumba · 742.110; moxie · Bloques
Bravos · 456.900; zeppo_77 · Puño Neón · 312.000; nia.pix · Galaxia Chicle · 204.880; kaiser_88 ·
Cometa Loca · 15.880.

**`achievements`**: "Leyenda" → `desc: "Supera 15.000 pts"`; the rest unchanged.

## 3. Game model (engine state, `lib/games/cometa-loca/`)

| Entity   | Fields                                                                                          | Rules                                                                               |
| -------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Session  | phase (`idle`/`playing`/`won`/`lost`), paused, score, lives (3→0), wave n (1–6), waveElapsed ms | `idle → playing → won \| lost`; restart → fresh session                             |
| Ship     | x, y, recoveryLeft ms, fireCooldown ms                                                          | 360 px/s, clamped; recovery 2 000 ms after a hit                                    |
| Shot     | x, y                                                                                            | 720 px/s up; ≤ 4 alive; removed on first hit or above the top                       |
| Asteroid | x, y, r, size (S/M/L), hp (1/2/3), vy, shape vertices, angle, spin, cracks                      | falls at its wave's speed; breaks at hp 0 (points) or by shield/ship (no points)    |
| Scrap    | x, y, vy, angle                                                                                 | collected → 10 × multiplier, chain + 1, gauge + 1; below the bottom → chain 0       |
| Shield   | gauge 0–5, activeLeft ms                                                                        | starts 5; activates only at 5 and when off; 2 000 ms; gauge → 0                     |
| Chain    | chain ≥ 0, multiplier = min(1 + ⌊chain/2⌋, 5)                                                   | reset on hit or lost scrap; carries over waves                                      |
| Wave     | n, schedule (sorted spawn events: time, kind, size), fall speed 120 + 30(n − 1)                 | 9 + 3n asteroids (n + 3 per size) and 4 + n scrap within the first 28 s; lasts 30 s |
| Ending   | won, left ms (1 000)                                                                            | world frozen; then final stats, phase, `onEnd` once                                 |

Stats sent to the portal: `{ score, lives, level }` (level = wave).

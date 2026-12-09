# Proposed Palettes: Game Skins

Source: `skin-designer` audit of 2026-12-09 (against the provisional skins contract; no skin
system existed). Clásico values are today's code, with their location. Neón values derive from
the `app/globals.css` tokens with more brightness; glow is `shadowBlur` in logical pixels. Retro
is flat, glow 0. Values may be tuned in implementation as long as spec FR-002 to FR-006 hold.

Shared Neón set: pink `#FF3A9D`, cyan `#2EF6FF`, gold `#FFE433`, lime `#66FF33`, danger
`#FF4D4D`, violet `#C3B8FF`, line `#3A2F6B`, background `#05050D` (token `void`).

## Bloques Bravos

Retro flavour: 4-shade green handheld (`#0F380F`, `#306230`, `#8BAC0F`, `#9BBC0F`), light
background. Today: `lib/games/bloques-bravos/engine.ts:34-36`, `pieces.ts:22-32`, literals at
`engine.ts:295`, `299`, ghost alpha `engine.ts:365`. No glow, no flashes.

| Role                      | Clásico                  | Neón (hex · glow)       | Retro                       |
| ------------------------- | ------------------------ | ----------------------- | --------------------------- |
| board background          | `#0B0B1A`                | `#05050D`               | `#9BBC0F`                   |
| side background           | `#06060F`                | `#020208`               | `#8BAC0F`                   |
| grid, next frame, divider | `#2A2347`                | `#3A2F6B`               | `#306230`                   |
| I                         | `#00E5FF`                | `#2EF6FF`               | `#0F380F`, plain            |
| O                         | `#FFD60A`                | `#FFE433`               | `#306230`, plain            |
| T                         | `#FF2E88`                | `#FF3A9D`               | `#0F380F` + inner square    |
| S                         | `#39FF14`                | `#66FF33`               | `#306230` + inner square    |
| Z                         | `#FF3B3B`                | `#FF4D4D`               | `#0F380F` + centre dot      |
| J                         | `#4D7CFF`                | `#6B95FF`               | `#306230` + centre dot      |
| L                         | `#FF9F1C`                | `#FFAA2E`               | `#0F380F` + horizontal band |
| nut                       | `#A59FC7`                | `#C3B8FF`               | `#306230` + hole            |
| pattern / hole mark       | —                        | —                       | `#9BBC0F`                   |
| block highlight           | `rgba(255,255,255,0.12)` | `rgba(255,255,255,0.2)` | none                        |
| nut recess                | `rgba(0,0,0,0.25)`       | `rgba(0,0,0,0.35)`      | `#9BBC0F` solid             |
| ghost                     | alpha 0.2                | alpha 0.2               | 1-px outline `#306230`      |
| glow, active and next     | 0                        | 10, piece colour        | 0                           |
| glow, locked blocks       | 0                        | 0 (4 if performance ok) | 0                           |

Checks: J on ink 5.2:1 (lowest in Clásico); J on `#05050D` ≈ 6.8:1; Retro `#0F380F` on
`#9BBC0F` ≈ 6:1 and `#306230` on `#9BBC0F` ≈ 3.3:1 (both > 3:1 for graphics). The two dark retro
shades are only ≈ 1.8:1 apart, hence a pattern per piece. Portal overlay `bg-deep/60` over
`#9BBC0F` ≈ `#424F0F`; text `#f2f0ff` on it ≈ 7.9:1.

## La Culebrita

Retro flavour: green phosphor (`#031A09`, `#0B3D18`, `#1E9E3E`, `#66FF7A`, `#D4FFD9`). Today:
`lib/games/la-culebrita/rules.ts:76-84`; fixed blurs at `engine.ts:332` (18), `391` (12), `419`
(12). Reduced motion: fixed final flash (`engine.ts:345`), golden fruit at alpha 0.5 (`327`).

| Role                       | Clásico                  | Neón (hex · glow)       | Retro                               |
| -------------------------- | ------------------------ | ----------------------- | ----------------------------------- |
| background                 | `#0B0B1A`                | `#05050D`               | `#031A09`                           |
| grid                       | `#2A2347`                | `#3A2F6B`               | `#0B3D18`                           |
| body                       | `#39FF14` · 0            | `#66FF33` · 6           | `#1E9E3E`                           |
| head                       | `#39FF14` · 12           | `#66FF33` · 18          | `#66FF7A` · 0                       |
| fruit                      | `#FF2E88` · halo 12      | `#FF3A9D` · 18          | `#D4FFD9`, no halo                  |
| leaf                       | `#39FF14`                | `#66FF33`               | `#66FF7A`                           |
| fruit shade                | `rgba(0,0,0,0.3)`        | `rgba(0,0,0,0.3)`       | `#1E9E3E` solid                     |
| golden fruit               | `#FFD60A` · 18           | `#FFE433` · 24          | `#D4FFD9` + cross + 1-px cell frame |
| white (eyes, shine, cross) | `#FFFFFF`                | `#FFFFFF`               | `#D4FFD9`                           |
| pupil                      | `#0B0B1A`                | `#05050D`               | `#031A09`                           |
| body highlight             | `rgba(255,255,255,0.12)` | `rgba(255,255,255,0.2)` | none                                |
| halo alpha                 | 0.35                     | 0.45                    | 0 (no halo)                         |
| win flash                  | `#FFD60A`                | `#FFE433` · 18          | `#D4FFD9`                           |
| head on loss               | `#FF3B3B`                | `#FF4D4D` · 18          | `#031A09` ("off", eyes visible)     |

Checks: lime on ink ≈ 14:1; Retro body ≈ 5.2:1, head ≈ 14:1 on background. Retro fruit vs head
≈ 1.2:1: told apart by shape (berry with leaf vs rounded square with eyes attached to the body).
Neón body glow: draw the body as one path and fill once; otherwise keep body glow 0.

## Cometa Loca

Retro flavour: amber phosphor (`#120A00`, `#4A2E00`, `#A86B00`, `#FFB000`, `#FFE0A0`). Today:
`lib/games/cometa-loca/rules.ts:122-131`; star alphas `engine.ts:98-102`; random CYAN/VIOLET
asteroid colour `engine.ts:256`; blurs at 471, 496, 529, 559, 593, 606, 617, 636; alphas at 467,
476, 587. Reduced motion: still stars (396), alpha 0.5 instead of blink (576), DANGER ship without
burst on loss (551).

| Role                               | Clásico                        | Neón (hex · glow)           | Retro                                    |
| ---------------------------------- | ------------------------------ | --------------------------- | ---------------------------------------- |
| background                         | `#0B0B1A`                      | `#05050D`                   | `#120A00`                                |
| stars per layer                    | `#FFFFFF` at 0.25 / 0.45 / 0.8 | `#FFFFFF` at 0.35 / 0.6 / 1 | `#4A2E00`, `#4A2E00`, `#A86B00`, alpha 1 |
| ship                               | `#FF2E88` · 16                 | `#FF3A9D` · 22              | `#FFE0A0`                                |
| flame                              | `#00E5FF` · 0                  | `#2EF6FF` · 10              | `#FFB000`                                |
| asteroid A                         | `#00E5FF` · 12                 | `#2EF6FF` · 16              | `#A86B00`                                |
| asteroid B                         | `#A59FC7` · 12                 | `#C3B8FF` · 16              | `#A86B00`                                |
| asteroid fill / crack alpha        | 0.18 / 0.8                     | 0.25 / 0.9                  | 0 / 1                                    |
| scrap                              | `#FFD60A` · 10                 | `#FFE433` · 14              | `#FFB000`                                |
| scrap hole                         | `#0B0B1A`                      | `#05050D`                   | `#120A00`                                |
| shots                              | `#39FF14` · 8                  | `#66FF33` · 12              | `#FFB000`                                |
| shield ring / fill alpha           | `#00E5FF` · 18, 0.12           | `#2EF6FF` · 24, 0.18        | `#FFB000`, fill 0                        |
| multiplier on                      | `#FFD60A` · 8                  | `#FFE433` · 10              | `#FFB000`                                |
| charge on (full)                   | `#00E5FF` · 10                 | `#2EF6FF` · 14              | `#FFE0A0`                                |
| indicator off                      | `#2A2347`                      | `#3A2F6B`                   | `#4A2E00`                                |
| loss burst (still, reduced motion) | `#FF3B3B` · 14                 | `#FF4D4D` · 20              | `#FFE0A0`; still: `#A86B00`              |
| win flash                          | `#FFD60A` / `#FF2E88`          | `#FFE433` / `#FF3A9D`       | `#FFB000` / `#FFE0A0`                    |

Checks (Retro): ship on background ≈ 15:1; asteroid on background ≈ 4.5:1, vs ship ≈ 3.4:1;
scrap vs asteroid ≈ 2.4:1 plus shape (filled hexagon with hole vs outline). Shots and scrap share
a colour but differ in shape and direction. The two asteroid colours carry no game meaning.
Reduced motion: win stays `#FFB000`, loss `#A86B00`, then the portal notice.

## Ladrillazo (sprites)

Retro flavour: 4 greys "Pocket" on dark (`#101418`, `#4A5560`, `#8C99A6`, `#E0E6EB`). Today:
sprites from `public/games/ladrillazo/spritesheet-breakout.png` (`sprites.ts:12-20`, `34-42`;
drawn at `engine.ts:330-352`); background is the cabinet's CSS `bg-black`
(`components/game/LadrillazoCanvas.tsx:46`) because the engine uses `clearRect`
(`engine.ts:324`). Sprite colours estimated by eye, not measured. No glow, no flashes.

| Role                   | Clásico                | Neón (tint target · glow)       | Retro (luminance mapping)                          |
| ---------------------- | ---------------------- | ------------------------------- | -------------------------------------------------- |
| background             | `#000000`              | `#05050D`                       | `#101418`                                          |
| red row                | original sprite        | `#FF4D4D` · 6                   | shadows `#4A5560`, body `#8C99A6`, shine `#E0E6EB` |
| orange row (`hotpink`) | original sprite        | `#FFAA2E` · 6                   | same                                               |
| yellow row             | original sprite        | `#FFE433` · 6                   | same                                               |
| teal row (`cyan`)      | original sprite        | `#2EF6FF` · 6                   | same                                               |
| blue row (`green`)     | original sprite        | `#6B95FF` · 6                   | same                                               |
| purple row (`magenta`) | original sprite        | `#C77DFF` · 6                   | same                                               |
| explosions             | original sprite        | its row's tint · 6              | same                                               |
| paddle                 | original (silver, red) | saturation ×1.25 · 14 `#2EF6FF` | `#E0E6EB`, stripes `#4A5560`                       |
| ball                   | original (silver)      | brightness ×1.1 · 12 `#FFFFFF`  | `#E0E6EB`                                          |

Sprite approach (chosen): recolour an offscreen copy of the sheet once at load time (`loadSpritesheet`
already copies it to an offscreen canvas, `sprites.ts:50-59`; same origin, so pixel access works).
Rejected: per-frame canvas `filter` (cost every frame, uneven Safari support, cannot hit an exact
4-colour palette) and drawing shapes instead of sprites (loses the art and animated explosions).

As implemented: Neón multiplies saturation ×1.25 and lightness ×1.1 on the whole sheet (paddle
and ball included), then tints each row's brick and explosion frames toward its target colour,
keeping the shading (`tintRect` in `sprites.ts`). Retro maps luminance with thresholds 40 / 100 /
170, measured on the sheet (outlines < 40, brick bodies ≈ 72–154, silver ≈ 187), to
`#4A5560` / `#8C99A6` / `#8C99A6` / `#E0E6EB`, so no sprite pixel takes the background colour.

Checks: ball on Retro background ≈ 15:1; ball (16-px circle) vs bricks (64×32 rectangles) told
apart by shape. Rows carry no game meaning (all bricks score 10).

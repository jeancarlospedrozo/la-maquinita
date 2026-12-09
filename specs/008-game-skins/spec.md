# Feature Specification: Game Skins (clásico, neon y retro for every real game)

**Feature Branch**: `feat/skin-designer`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "Sistema de skins para los juegos con motor real (ladrillazo,
bloques-bravos, la-culebrita, cometa-loca): cada juego tiene al menos tres skins, "clasico" (por
defecto, el look actual sin cambios), "neon" (más brillo y glow) y "retro" (paleta limitada de 4–5
colores, sin glow, con un estilo propio por juego: Bloques Bravos verde de portátil de 4 tonos, La
Culebrita fósforo verde, Cometa Loca fósforo ámbar, Ladrillazo 4 grises tipo "Pocket"). Tipo
SkinKey = "clasico" | "neon" | "retro" en lib/games/engine.ts; cada motor expone
lib/games/<slug>/skins.ts con una paleta por skin que cubre todos sus roles de color y glow
(ningún color fijo fuera de la paleta); el motor recibe la skin al crearse (contrato de motor v2.1
intacto salvo esa opción). Selector de skin en la pantalla del juego (estado start, junto a PRESS
START, desactivado durante la partida), etiquetas "Clásico", "Neón", "Retro". La elección se
recuerda por juego en localStorage (clave lm-skins, JSON por slug), con vuelta a clasico si falta
o no es válida; se lee en efectos/manejadores (Cache Components). En retro, lo que hoy se
distingue solo por color sigue distinguible: motivo por pieza y fantasma con contorno en Bloques
Bravos, marco de 1 px en la fruta dorada de La Culebrita. Ladrillazo: los sprites de Petraheim se
tratan con una copia teñida/cuantizada fuera de pantalla al cargar (la licencia lo permite) y su
fondo pasa del CSS a la paleta (clasico #000000). Los efectos siguen respetando
prefers-reduced-motion. Las skins no afectan a puntuaciones ni a Supabase. Paletas propuestas:
informe del subagente skin-designer."

**Scope note**: Today each real game draws with colours fixed in its own code, so every player
sees one look. This feature gives each of the four real games three looks ("skins") that the
player picks on the play screen: **Clásico** (today's look, pixel-identical, and the default),
**Neón** (brighter colours with glow) and **Retro** (a small, flat palette with its own flavour per
game). Skins change only what the game canvas draws; the portal chrome, the HUD, the overlays,
the rules, the scores and the leaderboards stay exactly as they are. The proposed palettes, role by
role, are in [palettes.md](./palettes.md) (from the `skin-designer` audit of 2026-12-09). Demo
games (no engine) have no canvas and get no skins.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Pick a skin before playing (Priority: P1)

A visitor opens the play screen of a real game. On the start screen, next to "PRESS START", a
selector shows "Clásico", "Neón" and "Retro", with "Clásico" selected the first time. The player
picks "Retro", the game area redraws in that game's retro palette, and the player starts the game
in that look.

**Why this priority**: It is the feature's purpose: choosing how the game looks.

**Independent Test**: On La Culebrita's play screen, choose each skin in turn before starting:
the canvas changes look each time, and the game then plays in the chosen skin.

**Acceptance Scenarios**:

1. **Given** a real game's play screen is on its start screen, **When** it appears, **Then** a
   skin selector with the three options "Clásico", "Neón", "Retro" is visible next to "PRESS
   START", with the remembered skin (or "Clásico") selected.
2. **Given** the start screen, **When** the player picks another skin, **Then** the game area
   shows that skin before the game starts, without reloading the page and without losing the
   remembered personal best or leaderboard.
3. **Given** a game in progress or paused, **When** the player looks for the selector, **Then** it
   is not available; the skin cannot change mid-game.
4. **Given** the game ended (won or lost, no record to save), **When** the end screen shows,
   **Then** the selector is available there too, and "Reintentar" starts the next game in the
   skin chosen (research R2: the screen never returns to the start state after a game).
5. **Given** a keyboard-only player, **When** they tab to the selector, **Then** each option can be
   focused and chosen with the keyboard and announces its Spanish name, and pressing the start
   key still starts the game.

---

### User Story 2 - The choice is remembered per game (Priority: P1)

A player chooses "Neón" in Cometa Loca and "Retro" in Bloques Bravos. Days later, in the same
browser, each game opens in the skin chosen for it.

**Why this priority**: Without memory the player re-picks every visit, which defeats the choice.

**Independent Test**: Pick different skins in two games, reload both play screens: each shows its
own last choice. Clear site data: both show "Clásico".

**Acceptance Scenarios**:

1. **Given** the player chose a skin for a game, **When** they open that game's play screen again
   in the same browser, **Then** it starts in that skin.
2. **Given** a game the player never customised, **When** they open it, **Then** it uses
   "Clásico", whatever other games use.
3. **Given** the stored choice is missing, unreadable or names a skin that does not exist,
   **When** the play screen opens, **Then** it uses "Clásico" and works normally.
4. **Given** storage is unavailable (private mode, blocked), **When** the player picks a skin,
   **Then** the skin applies for that visit and nothing breaks; it is simply not remembered.

---

### User Story 3 - Clásico is exactly today's look (Priority: P1)

A returning player who never touches the selector sees every real game exactly as before.

**Why this priority**: Clásico is the design reference; the feature must not change it.

**Independent Test**: Screenshot each real game's canvas in Clásico at the same moment before
and after the change: the images match.

**Acceptance Scenarios**:

1. **Given** any real game in Clásico, **When** it is played, **Then** every colour, glow and
   effect is identical to the current version, including Ladrillazo's black background.
2. **Given** a reduced-motion preference, **When** a game is played in Clásico, **Then** it
   behaves exactly as today.

---

### User Story 4 - Neón looks brighter (Priority: P2)

A player picks "Neón": the game keeps its colours' identity but brighter, and the important
pieces (the player, targets, shots, the snake's head and body, the pieces in play, Ladrillazo's
bricks, paddle and ball) glow.

**Why this priority**: The first of the two new looks; it builds on the portal's own neon style.

**Independent Test**: Play each real game in Neón: the background is darker, colours are brighter
than in Clásico and the listed elements glow; the game stays smooth.

**Acceptance Scenarios**:

1. **Given** Neón in any real game, **When** it is played, **Then** the elements listed for that
   game in palettes.md glow and every other role uses its Neón colour.
2. **Given** Neón, **When** the game runs on a typical phone, **Then** it stays as smooth as in
   Clásico (no visible stutter added by the glow).

---

### User Story 5 - Retro has its own flavour per game (Priority: P2)

A player picks "Retro": Bloques Bravos looks like a 4-shade green handheld on a light background,
La Culebrita like a green phosphor screen, Cometa Loca like an amber phosphor screen and
Ladrillazo like a 4-grey "Pocket" handheld. There is no glow and the colours are flat.

**Why this priority**: The second new look; it needs extra care so the game stays readable.

**Independent Test**: Play each real game in Retro: only that game's retro colours appear, nothing
glows, and everything the player must tell apart can still be told apart.

**Acceptance Scenarios**:

1. **Given** Retro in any real game, **When** it is played, **Then** the canvas uses only that
   game's retro colours (at most 5) and nothing glows.
2. **Given** Retro in Bloques Bravos, **When** pieces lock on the board, **Then** each piece type
   is still recognisable by its own pattern (plain, inner square, dot, stripe, or the nut's hole),
   and the ghost piece shows as an outline.
3. **Given** Retro in La Culebrita, **When** a golden fruit appears, **Then** it is told apart from
   a normal fruit by its cross and a 1-px frame around its cell; the fruit is told apart from the
   snake by its shape; winning lights the whole snake and losing turns the head off.
4. **Given** Retro in Cometa Loca, **When** asteroids, scrap and shots are on screen, **Then** they
   are told apart by shape (outline rock, filled hexagon with a hole, thin bar).
5. **Given** Retro in Ladrillazo, **When** it is played, **Then** the original pixel art (bricks,
   explosions, paddle, ball) keeps its shapes and shading, mapped to the four greys.
6. **Given** the portal overlays (pause, end screens, notices) over a Retro canvas, including
   Bloques Bravos' light background, **When** they appear, **Then** their text stays readable.

---

### User Story 6 - Scores and the rest of the portal are unaffected (Priority: P1)

Skins are cosmetic. Scores, personal bests, the record screen, leaderboards, rankings, the
catalog and demo games behave as before, whatever skin is used.

**Why this priority**: A cosmetic option must never change competition or break other screens.

**Independent Test**: Play the same game in each skin and save a score: saving and leaderboards
work the same; demo games show no selector.

**Acceptance Scenarios**:

1. **Given** any skin, **When** a game ends with a qualifying score, **Then** the record flow and
   saving work exactly as today, and the leaderboard shows no skin information.
2. **Given** a demo game's play screen, **When** it opens, **Then** no skin selector is shown.
3. **Given** a real game added later, **When** it is integrated, **Then** it is expected to ship
   with the three skins (the add-game workflow says so).

### Edge Cases

- Ladrillazo's sprite sheet fails to load: the existing error and retry flow works in every skin;
  after a retry the chosen skin is applied.
- Preparing Ladrillazo's recoloured sprites must not noticeably lengthen loading; if the
  recolouring cannot run, the game falls back to the original sprites rather than failing.
- The player changes skin several times quickly on the start screen: the last choice wins and only
  one game instance runs.
- The player changes skin and leaves without playing: the choice is still remembered.
- Reduced motion: no skin adds animation, pulsing or flashing; each game's existing
  reduced-motion behaviour (fixed final flash, still stars, alpha instead of blinking) is kept in
  every skin, using that skin's colours.
- Mobile portrait (Bloques Bravos 3:4) and desktop 4:3: the selector fits the start screen without
  covering "PRESS START" or the game area's important content.
- The `object-contain` bars around the canvas stay as today (they belong to the cabinet, not the
  skin).
- The stored value holds skins for slugs that no longer exist: they are ignored.

## Requirements _(mandatory)_

### Functional Requirements

**Skins**

- **FR-001**: Every game with a real engine (ladrillazo, bloques-bravos, la-culebrita,
  cometa-loca) MUST offer at least three skins with the keys `clasico`, `neon` and `retro`,
  labelled in the UI "Clásico", "Neón" and "Retro".
- **FR-002**: `clasico` MUST be the default and MUST reproduce each game's current look exactly
  (colours, glow, transparency, effects). Ladrillazo's background, today provided by the cabinet's
  black, becomes part of its palette with the same value (#000000).
- **FR-003**: Each game MUST define one palette per skin that covers every colour role and glow
  level it draws; no colour used by the game's drawing may live outside its palettes.
- **FR-004**: `neon` MUST use brighter colours derived from the portal's tokens and give a glow to
  the roles listed for that game in palettes.md.
- **FR-005**: `retro` MUST use at most 5 colours per game, no glow and flat fills, with the flavour
  set per game: Bloques Bravos 4-shade green handheld, La Culebrita green phosphor, Cometa Loca
  amber phosphor, Ladrillazo 4 greys "Pocket".
- **FR-006**: Anything the player needs to tell apart that today differs only by colour MUST stay
  distinguishable in every skin: per-piece patterns and an outline ghost in Bloques Bravos Retro;
  a 1-px frame on the golden fruit and a "head off" losing state in La Culebrita Retro.
- **FR-007**: Ladrillazo MUST keep its original pixel art in every skin; Neón and Retro recolour
  it once when the sprites load (tint per brick row for Neón, 4-grey mapping by brightness for
  Retro), with no new image assets and no per-frame cost. If the recolouring fails, the original
  sprites are used.
- **FR-008**: Skins MUST NOT add animation; every existing reduced-motion behaviour MUST hold in
  every skin.
- **FR-009**: Skins MUST NOT change game rules, timing, difficulty, scoring or the HUD.

**Choosing and remembering**

- **FR-010**: The play screen of a real game MUST show a skin selector on its start screen, next to
  "PRESS START", and on its end screen. It MUST NOT be shown while loading, playing, paused or
  entering a record.
- **FR-011**: Changing skin on the start or end screen MUST redraw the game area in the new skin without a
  page reload; the game always starts in the selected skin.
- **FR-012**: The choice MUST be remembered per game in the browser (one entry per game slug).
  Missing, unreadable or unknown values MUST fall back to `clasico`. Unavailable storage MUST NOT
  break the screen.
- **FR-013**: The remembered choice MUST be read only in the browser after the page has loaded, so
  pages stay prerendered and server and client render the same first frame.
- **FR-014**: The selector MUST be operable with mouse, touch and keyboard, show which option is
  active, and have Spanish accessible names.
- **FR-015**: Demo games (no engine) MUST NOT show the selector.

**Contract and documentation**

- **FR-016**: The engine contract MUST gain only the skin: an initial skin given when the game is
  created and a way to change it without reloading the game (research R1). Everything else in
  contract v2.1 stays as it is. A new skins contract document
  MUST describe the skin keys, palette coverage and the selector/memory rules.
- **FR-017**: The add-game workflow and the project documentation MUST state that every new real
  game ships with the three skins, and the `skin-designer` agent MUST audit against the new
  contract.
- **FR-018**: Skins MUST NOT be sent to or stored in the backend, and MUST NOT affect saved
  scores or leaderboards.

### Key Entities

- **Skin**: one of `clasico`, `neon`, `retro`; a Spanish label; `clasico` is the default.
- **Palette**: per game and skin, the value of every colour role and glow level the game draws
  (see palettes.md). Retro palettes also define the per-game patterns or frames needed by FR-006.
- **Skin choice**: per browser, a map from game slug to skin; absent entries mean `clasico`.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 4 of 4 real games offer the three skins; 12 of 12 game × skin combinations are
  playable from start to end.
- **SC-002**: In Clásico, before/after screenshots of each real game at the same moment match
  (no visible difference).
- **SC-003**: A player can change skin in 2 interactions or fewer from the start screen, and the
  change is visible in under half a second.
- **SC-004**: After a reload, 100 % of games show the skin last chosen for them in that browser.
- **SC-005**: In each Retro skin, a tester names every piece type, fruit type or object class
  correctly from a still screenshot.
- **SC-006**: In Neón and Retro, games run as smoothly as in Clásico on a typical phone (no
  noticeable stutter in a 2-minute game).
- **SC-007**: Ladrillazo's loading time in Neón or Retro is not noticeably longer than in Clásico.
- **SC-008**: Scores saved in any skin appear on the leaderboards exactly as before; no leaderboard
  or backend change is needed.

## Assumptions

- The skin is fixed for the length of a game; changing it mid-game is out of scope.
- The selector lives only on the play screen's start and end states; the detail page and catalog are
  unchanged.
- Petraheim's licence allows derived (recoloured) versions of Ladrillazo's sprite sheet, with the
  existing credit kept (confirmed by the user on 2026-12-09).
- Skins apply to the game canvas only; the portal's own theme, CRT overlay and HUD are unchanged.
- The palettes in palettes.md are the starting point; exact values may be tuned during
  implementation as long as FR-002 to FR-006 hold.
- The browser memory follows the existing `lm-*` key convention (`lm-skins`).
- Out of scope: more than three skins, skins for demo games, user-made skins, syncing skins across
  devices or accounts, sound changes.

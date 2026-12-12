# Feature Specification: Salto Pixel Integration (original vertical platformer with leaderboard)

**Feature Branch**: `009-salto-pixel-integration`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "[add-game] Integrar Salto Pixel (salto-pixel) como juego real con
leaderboard. Origen: diseño original (sin referencia): plataformas de subida vertical. Un pixel
(cuadrado dibujado con dos ojos, sin texto) rebota solo cada vez que cae sobre una plataforma; el
jugador solo controla el movimiento horizontal. Campo lógico 450×600, cámara que solo sube, bordes
laterales que dan la vuelta. Plataformas normales, frágiles, resortes y móviles. 5 tramos de 40
plataformas y 10 monedas cada uno, recuentos fijos y posiciones sorteadas; la distancia vertical
entre plataformas nunca supera la altura de un salto. Frágiles y móviles desde el tramo 2; en los
tramos 4 y 5 la cámara sube sola, despacio. Al final del tramo 5 está «su pantalla» (meta). 3
vidas: caer por debajo de la cámara quita una y el pixel reaparece sobre una plataforma de rescate
que parpadea 2 s (no puntúa). Fases idle → playing → won | lost, con un momento final de 1 s sin
texto. Arte dibujado, sin recursos, sin sonido, sin Notice. Aspectos clasico, neon y retro.
Catálogo: actualizar la demo Salto Pixel (Plataformas), record 8.640, duration «< 3 min»,
descripción nueva. Motor: contrato v2.2, encaja tal cual; mobileAspect 3/4, stats lives y level,
touch left/right hold y a press, aLabel «A · salto extra». Controles ≤ 3 filas. Puntuación: +10
por plataforma nueva, +50 por moneda, +250 × n por tramo, +1.000 por vida restante; max_score
11250, score_step 10. Fuera de alcance: otros juegos, cuentas, cambios en lib/leaderboard.ts o en
las funciones SQL, sonido, avisos de tramo en pantalla."

**Scope note**: There is no source game. Salto Pixel is an original game in the vertical-platformer
genre, designed for the portal from its existing demo catalog entry: a lost pixel bounces upward,
platform after platform, to get back to its screen. It becomes the portal's fifth real game and the
first in "Plataformas", with saved scores, leaderboards and the three skins (Clásico, Neón, Retro)
exactly like the other real games (features 002, 004–008). The shared play screen already supports
everything it needs (held ◀ ▶, tapped A, lives and level indicators, 3:4 mobile field, skin
picker), so it does not change. Its look deliberately avoids the signature style of well-known
games of the genre (no squared-paper background, no doodled character).

## Clarifications

### Session 2026-12-11

- Q: ¿La plataforma ancha de salida es una de las 40 del tramo 1 y da +10? → A: No: es una
  plataforma extra, fuera de las 40, y no da puntos (cota 11.250 sin cambios).
- Q: Al reaparecer sobre la plataforma de rescate, ¿el pixel queda quieto o rebota ya? → A: Rebota
  en cuanto aparece, como en cualquier plataforma; la plataforma aguanta 2 s parpadeando y luego
  desaparece.
- Q: ¿Dónde aparece en horizontal la plataforma de rescate? → A: Siempre centrada en horizontal.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Play Salto Pixel for real (Priority: P1)

A visitor opens "Salto Pixel", presses "Jugar" and lands on the play screen. After the loading
screen and "PRESS START", the pixel stands on a platform near the bottom of a tall field. It
bounces by itself every time it lands on a platform; the player steers it left and right to land on
the next platform up, uses one extra jump per flight to save a bad landing, collects coins, and
climbs.

**Why this priority**: It is the feature's purpose: the first real platformer in the portal.

**Independent Test**: On a desktop browser, start a game: the pixel bounces by itself, ← → and A D
steer it, leaving through one side brings it back through the other, Space gives one extra jump in
the air, landing on a new platform adds 10 points, a coin adds 50, and falling below the bottom
edge three times ends the game.

**Acceptance Scenarios**:

1. **Given** the play screen is open, **When** loading finishes and the player starts, **Then** the
   field shows the pixel on a wide starting platform centred near the bottom, 0 points, 3 lives and
   level 1, and the pixel starts bouncing at once. The starting platform is not one of stage 1's 40
   platforms and never scores.
2. **Given** a game in progress, **When** the pixel lands on a platform while falling, **Then** it
   bounces straight up to a normal jump height of about 150 pixels of the 450×600 field. Platforms
   are only solid from above: the pixel passes through them while rising.
3. **Given** a game in progress, **When** the player holds ← or A (→ or D), **Then** the pixel moves
   left (right) at a constant speed of about 300 pixels per second while held, in the air and while
   bouncing; holding both cancels out.
4. **Given** the pixel leaves the field through the left or right edge, **Then** it reappears at
   once through the opposite edge at the same height and keeps moving.
5. **Given** the pixel is in the air and has not used its extra jump since it last landed, **When**
   the player presses Space, **Then** it jumps again from where it is, to the normal jump height.
   A second press before landing does nothing. Landing on any platform gives the extra jump back.
6. **Given** the pixel lands on a platform it has never landed on in this game, **Then** 10 points
   are added. Landing again on the same platform adds nothing.
7. **Given** a coin floats in the field, **When** the pixel touches it, **Then** the coin
   disappears and 50 points are added.
8. **Given** a game in progress, **When** the pixel falls below the bottom edge of the view,
   **Then** the player loses 1 life. With lives left, a rescue platform appears near the bottom of
   the view, always centred horizontally, with the pixel on it, and the pixel starts bouncing at once as on any platform; the
   rescue platform blinks for 2 seconds of play (about two bounces) and then vanishes, giving the
   player time to steer towards the next platforms. The rescue platform never scores.
9. **Given** the player has 1 life left, **When** the pixel falls below the bottom edge, **Then**
   there is a 1-second final moment without text, and then the game ends as lost and hands its
   final score to the portal.

---

### User Story 2 - Four kinds of platform (Priority: P1)

Beyond plain platforms, the climb has fragile platforms that crumble, springs that throw the pixel
much higher and platforms that slide sideways.

**Why this priority**: These are what the catalog description promises ("plataformas que se
desmoronan, resortes") and what makes the later stages harder.

**Independent Test**: In stage 2 or later, land on each kind of platform and check its behaviour.

**Acceptance Scenarios**:

1. **Given** a fragile platform, **When** the pixel lands on it, **Then** it bounces as on a normal
   platform (and scores 10 the first time), and the platform crumbles and disappears at once.
2. **Given** a spring platform, **When** the pixel lands on it, **Then** it bounces to twice the
   normal jump height (about 300 pixels).
3. **Given** a moving platform, **Then** it slides left and right at a steady speed within the
   field (it does not wrap), turning back at the edges; the pixel bounces off it like a normal one.
4. **Given** stage 1, **Then** it has only normal and spring platforms; fragile and moving
   platforms appear from stage 2 on, more of them in each stage.
5. **Given** any two consecutive platforms of a stage (in height), **Then** the vertical distance
   between them never exceeds the normal jump height, so every stage can always be climbed without
   springs or the extra jump.

---

### User Story 3 - Five stages and the way home (Priority: P1)

The game is a short, winnable climb: five stages of 40 platforms and 10 coins each. At the top of
stage 5 is the pixel's screen; reaching it wins the game.

**Why this priority**: The stages and the end condition define the score cap and the "< 3 min"
promise in the catalog.

**Independent Test**: Play (or let a tester play) through stage 1 and check that the level goes to
2 with a bonus of 250; then check that reaching the screen at the top of stage 5 shows the victory
screen.

**Acceptance Scenarios**:

1. **Given** a new game, **Then** each of the 5 stages has exactly 40 platforms and 10 coins.
   Their positions are drawn at random for every game, within the rules of User Story 2 scenario 5;
   every coin can be reached from a platform near it.
2. **Given** the pixel rises above the top of stage n (1 to 4) for the first time, **Then** 250 × n
   bonus points are added and the level becomes n + 1. A thin drawn line (no text) marks the border
   between stages.
3. **Given** the pixel rises, **Then** the view follows it upward and never moves down; anything
   that leaves the bottom of the view is gone for good.
4. **Given** stage 4 or 5 is running, **Then** the view also rises by itself, slowly (stage 4
   slower than stage 5), even when the pixel does not climb; a pixel that stays too low falls off
   the bottom. While a rescue platform is shown, the view does not rise by itself.
5. **Given** the pixel touches the screen at the top of stage 5, **Then** 250 × 5 = 1.250 bonus
   points and 1.000 per remaining life are added, the pixel enters its screen in a 1-second final
   moment without text, and then the game ends as a win and hands its final score to the portal.
6. **Given** a skilled player, **Then** a whole winning game takes about 2 to 4 minutes.

---

### User Story 4 - The cabinet reflects the real game (Priority: P1)

Around the field, the portal shows the real game: score, lives and level update as they change;
Pausa, Pantalla completa and Reiniciar act on the real game; the game is silent, so there is no
"Sonido" button; the controls panel and loading tip describe this game.

**Why this priority**: Without it the game looks pasted in (wrong controls, a pause that does not
stop the pixel).

**Independent Test**: During a game, fall once and finish stage 1, and check that lives, level and
score change at once on desktop and mobile; then try each cabinet button.

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** score, lives or level change, **Then** the portal shows
   the new values immediately (desktop "VIDAS" and "NIVEL" panels; mobile hearts and level), and no
   lines indicator is shown.
2. **Given** a game in progress, **When** the player presses P, Escape or "Pausa", **Then**
   everything freezes and the "PAUSA" overlay appears; "Continuar" resumes from the same position;
   paused time never moves anything and does not count towards the rescue or final-moment timers or
   the rising view.
3. **Given** any moment after loading, **When** the player presses "Reiniciar", **Then** a new game
   starts as in User Story 1 scenario 1, with new platform positions.
4. **Given** the play screen and the detail page, **When** the player reads the controls panel,
   **Then** it shows exactly 3 rows: keys "←", "→", "A", "D" with "Moverse (mantener)"; "ESPACIO"
   with "Salto extra (uno en el aire)"; "P" with "Pausa"; the in-game panel shows "← → · A D
   mover", "ESPACIO salto extra", "P pausa"; and the loading tip reads "Consejo: las plataformas
   que se desmoronan solo aguantan un rebote."
5. **Given** the play screen, **When** the player uses "Pantalla completa", **Then** the whole
   field stays visible, sharp and undistorted.
6. **Given** the game draws the field, **Then** it draws no text: stage borders are drawn lines,
   pause, game over and victory are portal overlays.
7. **Given** the play screen of Salto Pixel, **Then** the cabinet shows no "Sonido" button and no
   graphics credit line.

---

### User Story 5 - Scores, records and leaderboards (Priority: P1)

When the game ends, the portal shows its GAME OVER or victory screen, or the initials entry when
the score qualifies (beats this browser's best or enters the all-time top 10), and saves the score.
The "Salto Pixel" leaderboard appears on its detail page, in the play screen's record area and in
Rankings, exactly as for the other real games.

**Why this priority**: The integration's promise is "real game with leaderboard"; it reuses the
existing leaderboard seam without changes.

**Independent Test**: Play a game that qualifies, enter initials, and check that the score appears
on the detail page leaderboard, as the play screen's record or personal best, and in Rankings
(global and per game).

**Acceptance Scenarios**:

1. **Given** a finished game whose score qualifies, **When** the game ends, **Then** the
   "¡NUEVO RÉCORD!" initials screen appears, and saving shows its saving / saved / error-retry
   states as for the other real games.
2. **Given** a lost game that does not qualify, **Then** the "GAME OVER" screen shows the final
   score; **Given** a won game that does not qualify, **Then** the "¡VICTORIA!" screen shows it.
3. **Given** saved scores exist, **When** the player opens the detail page, Rankings "Por juego"
   (Salto Pixel) or the global records, **Then** they appear with the periods Hoy / Semana / Mes /
   Histórico; with no scores the empty state "Aún no hay récords. ¡Pon el primero!" shows instead
   of "próximamente".
4. **Given** the scoring cap, **Then** a saved score of 11.250 is accepted and 11.260 or a score
   that is not a multiple of 10 is rejected.

---

### User Story 6 - Three skins (Priority: P2)

Like every real game, Salto Pixel offers the "Aspecto" choice Clásico / Neón / Retro on its start
and end screens, and remembers it per game.

**Why this priority**: The skins contract (feature 008) requires all three for every real game.

**Independent Test**: On the start screen choose each skin and start a game; reload the page and
check the last choice is kept.

**Acceptance Scenarios**:

1. **Given** the start or end screen, **Then** the "Aspecto" picker shows Clásico, Neón and Retro,
   with Clásico by default; choosing one never starts a game.
2. **Given** Clásico, **Then** the pixel is pink, platforms are cyan and lime, coins gold, on the
   portal's dark ink background, with a soft glow.
3. **Given** Neón, **Then** the same scene is brighter with a stronger glow.
4. **Given** Retro, **Then** the scene uses at most 5 colours and no glow, with a flavour of its
   own (for example an amber monochrome monitor), and every kind of platform, the pixel, coins and
   the goal screen stay distinguishable.
5. **Given** a skin is changed between games, **Then** the next game uses it at once, without
   reloading the game.

---

### User Story 7 - Play on a phone (Priority: P2)

On a 390 px-wide touch screen the player can play a whole game with the touch pad only.

**Why this priority**: The portal is mobile-first; the game must be fully playable by touch.

**Independent Test**: On a 390×844 touch screen, start a game and finish stage 1 without keyboard
or mouse, using the extra jump once.

**Acceptance Scenarios**:

1. **Given** the mobile play screen, **Then** the touch pad shows ◀ ▶ and A, and no ▲ ▼ or B.
2. **Given** a game in progress, **When** the player holds ◀ or ▶, **Then** the pixel moves that way
   while held and stops on release.
3. **Given** the pixel is in the air, **When** the player taps A, **Then** it makes its extra jump
   as with Space.
4. **Given** the mobile play screen at 390×844, **Then** the whole field (3:4) and the touch pad are
   visible at the same time, with the field undistorted.
5. **Given** the detail page on mobile, **Then** the touch sentence reads "Táctil: ◀ ▶ para
   moverte, A para el salto extra."

---

### User Story 8 - Catalog content stays coherent (Priority: P2)

Salto Pixel's catalog entry must describe the real game and its sample numbers must be possible
scores.

**Why this priority**: A sample record of 98.420 for a game whose maximum is 11.250 would
contradict the real leaderboard.

**Independent Test**: Open the catalog and the Salto Pixel detail page and check the values below.

**Acceptance Scenarios**:

1. **Given** the detail page, **Then** the description reads: "Un pixel perdido intenta volver a su
   pantalla. Rebota solo de plataforma en plataforma: unas se desmoronan, otras son resortes, y hay
   monedas escondidas en cada rincón. Sube cinco tramos con tres vidas; si caes por debajo de la
   pantalla, pierdes una."
2. **Given** the catalog card and detail page, **Then** the sample record is 8.640 and the duration
   is "< 3 min".
3. **Given** the catalog card, **Then** name, address, category "Plataformas", badge "NUEVO",
   difficulty "Fácil", players "1 jugador" and tagline are unchanged.

---

### User Story 9 - The other games keep working (Priority: P1)

Adding a fifth game must not change Ladrillazo, Bloques Bravos, La Culebrita, Cometa Loca or the
demo games.

**Why this priority**: A regression in an existing real game would be worse than not having the
new one.

**Independent Test**: Re-run the quickstart scenarios of features 002/004, 005, 006, 007 and 008
after the change.

**Acceptance Scenarios**:

1. **Given** the Ladrillazo, Bloques Bravos, La Culebrita and Cometa Loca play screens, **When**
   their quickstart scenarios are run, **Then** they all pass unchanged.
2. **Given** any remaining demo-mode game, **When** its play screen is opened, **Then** the demo
   behaves as before.

### Edge Cases

- **Key held while the game starts or resumes**: the Space press used for "PRESS START" or
  "Continuar" must not spend the extra jump; held ← → keep steering once the game runs.
- **Window loses focus or the tab is hidden**: held movement is released; the portal pauses on a
  hidden tab as today.
- **Touch button released outside the button** (finger slides off): that movement stops.
- **Keyboard A vs. touch A**: on the keyboard, A moves left; on the touch pad, A is the extra jump.
  The controls copy keeps these apart (desktop rows vs. touch sentence).
- **Wrap and platforms**: platforms near an edge are drawn only where they are; the pixel crossing an
  edge can land on a platform on the other side. Moving platforms never wrap.
- **Landing on a fragile platform that another bounce already used**: it is gone, so the pixel
  falls through where it was.
- **Landing on two platforms in the same instant**: only the higher one counts.
- **Spring plus extra jump**: the extra jump is still available after a spring bounce; it resets
  the upward speed to the normal jump, it never adds to it.
- **Falling while the rescue platform is shown**: it costs a life as usual.
- **Losing the last life exactly when the pixel touches the screen**: the touch happens first; the
  game is won. A fall below the view never coincides with a touch at the top.
- **Final moment (1 s after the last fall or the win)**: input is ignored, the view stops, and the
  score cannot change; pausing freezes it and resuming continues it; "Reiniciar" during it starts a
  fresh game and the ended game reports nothing.
- **Reduced motion requested**: nothing blinks or flashes: the rescue platform is drawn at half
  opacity instead of blinking, and the final moment shows the pixel in a solid colour (lost: dim;
  won: inside its screen) for the second. Gameplay motion (bouncing, moving platforms, the rising
  view) does not change.
- **Leaderboard service unavailable**: the same "no disponible" states and save retry as the other
  real games; the game itself is unaffected.

## Requirements _(mandatory)_

### Functional Requirements

**Salto Pixel game**

- **FR-001**: The field MUST be 450×600 (3:4), drawn undistorted: 3:4 on mobile, centred in the
  4:3 game screen on desktop and in full screen.
- **FR-002**: The pixel MUST bounce automatically, to the normal jump height (about 150 pixels),
  every time it lands on a platform while falling. Platforms MUST be solid only from above.
- **FR-003**: Holding left or right MUST move the pixel horizontally at a constant speed (about 300
  px/s); the left and right edges MUST wrap around.
- **FR-004**: Once per flight (between two landings), the extra-jump input MUST relaunch the pixel
  upward at the normal jump speed from where it is.
- **FR-005**: There MUST be four kinds of platform: normal; fragile (crumbles after one bounce);
  spring (twice the normal jump height); moving (slides horizontally within the field, turning at
  the edges). Fragile and moving platforms MUST appear only from stage 2 on, more of them in later
  stages; the exact counts per stage are fixed and recorded in the plan.
- **FR-006**: The game MUST have 5 stages with exactly 40 platforms and 10 coins each, at positions
  drawn at random for every game. The vertical distance between consecutive platforms MUST never
  exceed the normal jump height, and every coin MUST be reachable.
- **FR-007**: The view MUST follow the pixel upward and never move down. In stages 4 and 5 it MUST
  also rise by itself slowly (stage 5 faster than stage 4), except while a rescue platform is
  shown.
- **FR-008**: The player MUST start with 3 lives and gain none. Falling below the bottom of the view
  MUST remove 1 life; with lives left, the pixel MUST reappear on a rescue platform near the bottom
  of the view, centred horizontally, and start bouncing at once; the rescue platform blinks for 2 seconds of play and then
  vanishes. The rescue platform MUST NOT
  score.
- **FR-009**: Scoring MUST be: +10 the first time the pixel lands on each of the 200 platforms;
  +50 per coin; +250 × n when the pixel first rises above the top of stage n; at the win, +1.000
  per remaining life. Nothing else scores: the starting platform and the rescue platform are extra
  platforms outside the 200 and give no points.
- **FR-010**: The level shown MUST be the current stage (1–5). Touching the screen at the top of
  stage 5 MUST add the stage-5 bonus and the lives bonus and end the game as a win.
- **FR-011**: The game MUST end as lost when the last life is lost. Before reporting either outcome
  it MUST show a 1-second final moment without text, during which no input has any effect and the
  score cannot change; pause and "Reiniciar" still work. It MUST then report its final score and
  the outcome once per game.
- **FR-012**: The game MUST draw an original look: a square pixel with two eyes, platforms
  distinguishable by kind, coins, the goal screen and thin stage-border lines, on a dark background.
  It MUST draw no text, use no third-party art, and avoid a squared-paper background or a doodled
  character.
- **FR-012a**: When the device requests reduced motion, the game MUST NOT blink or flash (Edge
  Cases); gameplay motion is unchanged.
- **FR-013**: Keyboard: ← → and A D held move; Space pressed is the extra jump (no repeat; default
  browser scrolling prevented). P, Escape, "PRESS START" and pause belong to the portal as for the
  other real games.
- **FR-014**: Touch: ◀ ▶ held move; A tapped is the extra jump; A on "PRESS START" starts the game,
  as for the other real games. No ▲ ▼ or B buttons are shown.
- **FR-015**: Pause MUST freeze movement, input and every timer; on resume no paused time is
  simulated. "Reiniciar" starts a fresh game with new positions. The game is silent; the cabinet
  MUST hide the "Sonido" button for it.
- **FR-016**: The game MUST load nothing that can fail (everything is drawn), so the "NO SE PUDO
  CARGAR EL JUEGO" screen never appears for it; loading MUST still pass through the loading screen
  to "PRESS START".
- **FR-017**: The stats area MUST show score, lives and level (no lines).
- **FR-018**: The game MUST offer the three skins Clásico (default), Neón and Retro (User Story 6),
  every colour coming from the active skin, switched without reloading.

**Catalog and copy**

- **FR-019**: The existing catalog entry "Salto Pixel" (address `salto-pixel`, "Plataformas") MUST
  become a real game that accepts scores, keeping its name, address, category, badge "NUEVO",
  difficulty, players and tagline. Its description MUST be the one in User Story 8 scenario 1, its
  sample record 8.640, its duration "< 3 min", and its controls copy the one in User Story 4
  scenario 4 and User Story 7 scenario 5. All new copy is Spanish (arcade terms only from the closed
  list).
- **FR-020**: The detail-page controls panel MUST keep at most 3 rows. No graphics credit line is
  shown for this game.
- **FR-021**: Sample values that represent Salto Pixel scores MUST be possible scores (≤ 11.250 and
  multiples of 10). Today only the catalog record (8.640) does.

**Leaderboard**

- **FR-022**: The leaderboard list of games that accept scores MUST include Salto Pixel with a
  maximum of 11.250 and a step of 10, added as a new versioned database change; the scoring rules,
  validation and leaderboard access stay unchanged.
- **FR-023**: Leaderboards, record, personal best and the initials flow MUST work for Salto Pixel
  on the detail page, the play screen and Rankings, with the same states as the other real games.

**Other games**

- **FR-024**: Ladrillazo, Bloques Bravos, La Culebrita, Cometa Loca and the demo games MUST behave
  exactly as before (User Story 9). The shared play screen needs no change for this game.

### Key Entities

- **Game (catalog entry)**: Salto Pixel, existing demo entry in Plataformas, now a real game with
  its own controls copy, description, duration and sample record.
- **Real game definition**: 3:4 on mobile, 4:3 slot on desktop; touch ◀ ▶ held, A tapped; A
  labelled "A · salto extra"; stats: lives and level; silent; no notices; no credit.
- **Game stats**: score, lives (3 → 0) and level (stage 1–5).
- **Stage**: number n (1–5), 40 platforms (fixed counts per kind), 10 coins, completion bonus
  250 × n; stages 4–5 have a self-rising view.
- **Platform**: kind (normal, fragile, spring, moving, rescue), position, whether it has been
  landed on (scored).
- **Skin**: Clásico, Neón or Retro palette for the whole scene.
- **Accepted game (leaderboard)**: slug `salto-pixel`, maximum score 11.250, score step 10.
- **Score**: as in feature 004 (initials, score, player, time); unchanged.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A player can go from the Salto Pixel detail page to a bouncing pixel in under 10
  seconds, and finish stage 1 with keyboard only on desktop and touch only at 390 px.
- **SC-002**: 100% of the Ladrillazo, Bloques Bravos, La Culebrita, Cometa Loca and skins
  quickstart scenarios still pass.
- **SC-003**: Every key and touch action in the controls copy does what it says; no copy mentions a
  feature the game lacks.
- **SC-004**: A qualifying score is visible on the detail page leaderboard, the play screen and
  Rankings within one reload after saving.
- **SC-005**: A score of 11.250 is accepted when saved; no game can produce a higher score, and
  every score is a multiple of 10.
- **SC-006**: At 390×844 the whole field and the touch pad are visible together; at 1440 px the
  detail page stays within 1440 px wide.
- **SC-007**: No English text appears in the new UI outside "PRESS START", "GAME OVER" and "INSERT
  COIN TO CONTINUE".
- **SC-008**: The game contains no third-party images; everything on the field is drawn by the
  game.
- **SC-009**: In 20 fresh games, every stage can be climbed from its first platform to its top
  using only normal bounces (no stuck stage).
- **SC-010**: A skilled player wins a whole game in about 2 to 4 minutes, consistent with the "< 3
  min" catalog duration for a typical game.
- **SC-011**: With reduced motion requested, nothing on the field blinks or flashes during a whole
  game.

## Assumptions

- The game is an original design in the vertical-platformer genre; its mechanics (automatic
  bouncing, fragile and spring platforms, horizontal steering with wrap) are common to the genre.
  Its lost-pixel theme, coins, five stages with a goal screen, extra jump and look are its own.
- `max_score` 11.250 is the sum of every point the game can give, because every stage has fixed
  counts and the game ends at the screen: 200 platforms × 10 = 2.000; 50 coins × 50 = 2.500; stage
  bonuses 250 × (1 + … + 5) = 3.750; remaining lives at most 3 × 1.000 = 3.000. Total 11.250. The
  rescue platform never scores, so falls do not raise the cap. Landing on all 200 platforms is
  practically impossible (springs skip several), so real games stay well below it. Every increment
  is a multiple of 10, so `score_step` is 10. Cheating below the cap is the accepted risk, as in
  feature 004.
- Platform and coin positions are random per game; only the counts per stage and the reachability
  rule are fixed. Nothing needs to be reproducible.
- The sample achievements on the detail page are shared by every game and are sample content; they
  stay unchanged ("Leyenda", "Supera 15.000 pts", is out of reach for this game, as it already is
  for Ladrillazo).
- Salto Pixel does not appear in the home "Top 5" today, so no home sample value changes.
- Changes to the leaderboard seam, the database functions, the shared play screen, player
  accounts, sound, an on-screen stage notice and other games are out of scope.
- The database change is developed locally, reviewed in the pull request and only then applied to
  the remote project.

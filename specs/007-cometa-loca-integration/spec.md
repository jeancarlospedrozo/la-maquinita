# Feature Specification: Cometa Loca Integration (original dodge-and-shoot game with leaderboard)

**Feature Branch**: `007-cometa-loca-integration`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "[add-game] Integrar Cometa Loca (cometa-loca) como juego real con
leaderboard. Origen: diseño original (sin referencia): shooter de esquivar y disparar. La nave se
mueve libre por un campo de 800×600 y dispara hacia arriba contra asteroides que caen en vertical
(no se parten, no hay wraparound ni nave que rota). 6 olas de 30 s con 2 s sin aparición entre
olas; la ola n trae 9+3n asteroides (un tercio de cada tamaño) y 4+n chatarras. 3 vidas. Escudo de
5 segmentos que carga la chatarra (X o B, 2 s). Multiplicador ×1–×5 por cadena de chatarra. Arte
de neón dibujado, sin recursos, sin sonido. Catálogo: actualizar la demo Cometa Loca (Shooter),
récord de ejemplo 12.480, descripción nueva; Top 5 de la portada y logro «Leyenda» ajustados.
Motor: contrato v2.1 de 006, encaja tal cual. Controles ≤ 3 filas. Puntuación: asteroide 10/20/30
y chatarra 10 × multiplicador, 100 × ola, 500 por vida al ganar; max_score 17550, score_step 10.
Fuera de alcance: otros juegos, cuentas, cambios en lib/leaderboard.ts o en las funciones SQL,
sonido, aviso «OLA N»."

**Scope note**: There is no source game. Cometa Loca is an original game in the dodge-and-shoot
genre, designed for the portal from its existing demo catalog entry: a comet broke into pieces
that fall towards the player's ship, and collecting space scrap raises a score multiplier and
charges a shield. It is deliberately unlike classic asteroid games: rocks fall straight down and
never split, there is no screen wrap and the ship does not rotate. It becomes the portal's fourth
real game and the first in "Shooter", with saved scores and leaderboards exactly like Ladrillazo,
Bloques Bravos and La Culebrita (features 002, 004, 005, 006). The shared play screen already
supports everything it needs (held d-pad and A, tapped B with the label "B · escudo", lives and
level indicators), so it does not change.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Play Cometa Loca for real (Priority: P1)

A visitor opens "Cometa Loca" (the home page's featured game), presses "Jugar" and lands on the
play screen. After the loading screen and "PRESS START", a starfield appears with the ship near the
bottom. Asteroids and pieces of scrap fall from the top. The player moves the ship in every
direction, holds fire to shoot asteroids, collects scrap to raise the multiplier and charge the
shield, and tries to survive six waves.

**Why this priority**: It is the feature's purpose: the first real Shooter in the portal.

**Independent Test**: On a desktop browser, start a game: the ship moves with the arrows and W A S
D, holding Space shoots, asteroids break after 1, 2 or 3 hits and add points, collected scrap adds
points and fills the shield, X activates the shield, and three hits end the game.

**Acceptance Scenarios**:

1. **Given** the play screen is open, **When** loading finishes and the player starts, **Then** the
   field shows the ship centred near the bottom, a full shield gauge, the multiplier at ×1, 0
   points, 3 lives and level 1, and wave 1 begins at once.
2. **Given** a game in progress, **When** the player holds an arrow key or W A S D, **Then** the
   ship moves that way (diagonals when two are held) at a constant speed and never leaves the
   field.
3. **Given** a game in progress, **When** the player holds Space, **Then** the ship fires upward
   automatically, one shot every 160 ms, with at most 4 of its shots on screen at once; releasing
   Space stops firing.
4. **Given** an asteroid is falling, **When** the ship's shots hit it, **Then** a small asteroid
   breaks after 1 hit, a medium after 2 and a large after 3, and breaking it adds 10, 20 or 30
   points × the current multiplier. Shots stop at the first asteroid they hit and pass through
   scrap.
5. **Given** scrap is falling, **When** the ship touches it, **Then** it is collected: it adds 10 ×
   the current multiplier, adds 1 to the scrap chain and fills one shield segment (up to 5).
6. **Given** the scrap chain is c, **Then** the multiplier is min(1 + ⌊c / 2⌋, 5): ×1 with 0–1
   pieces, ×2 with 2–3, ×3 with 4–5, ×4 with 6–7 and ×5 from 8 pieces on. Points for a piece of
   scrap use the multiplier before that piece is added to the chain.
7. **Given** the chain is above 0, **When** the ship is hit or a piece of scrap leaves the bottom
   of the field uncollected, **Then** the chain returns to 0 and the multiplier to ×1.
8. **Given** the shield gauge is full, **When** the player presses X, **Then** a shield surrounds
   the ship for 2 seconds of play, the gauge empties, and every asteroid the shield touches breaks
   without points and without harming the ship. With the gauge not full, X does nothing.
9. **Given** the ship is not shielded nor recovering, **When** an asteroid touches it, **Then** the
   player loses 1 life, the chain resets, that asteroid breaks without points, and the ship
   recovers for 2 seconds during which asteroids cannot harm it.
10. **Given** the player has 1 life left, **When** the ship is hit, **Then** the ship explodes in
    a 1-second final moment without text, and then the game ends as lost and hands its final score
    to the portal.

---

### User Story 2 - Six waves and a win (Priority: P1)

The game is a short, winnable run: six waves of 30 seconds, each faster and fuller than the last.
Surviving the sixth wave wins the game.

**Why this priority**: The end condition and the wave rules define the scoring cap and the
"partidas de 3 minutos" promise in the catalog.

**Independent Test**: Play (or let a tester play) through wave 1 and check that the level goes to
2 with a bonus of 100; then check that surviving wave 6 shows the victory screen.

**Acceptance Scenarios**:

1. **Given** wave n (1 to 6) is running, **Then** it lasts 30 seconds of play; during its first 28
   seconds exactly 9 + 3n asteroids (12, 15, 18, 21, 24, 27), one third of each size, and exactly
   4 + n pieces of scrap (5 to 10) appear at random horizontal positions at the top, spread over
   those 28 seconds; nothing new appears in its last 2 seconds.
2. **Given** wave n, **Then** asteroids and scrap fall straight down at 120 + 30 × (n − 1) pixels
   per second of the 800×600 field (120 in wave 1, 270 in wave 6); objects keep the speed they
   were created with.
3. **Given** wave n reaches its 30 seconds with lives left, **Then** 100 × n bonus points are added
   (not multiplied) and, for waves 1–5, the level becomes n + 1 and the next wave starts; objects
   still on screen keep falling.
4. **Given** wave 6 reaches its 30 seconds with lives left, **Then** 600 bonus points and 500 per
   remaining life are added, the ship flashes gold for a 1-second final moment without text, and
   then the game ends as a win and hands its final score to the portal.
5. **Given** a whole game, **Then** it lasts at most 3 minutes of play plus the final moment.

---

### User Story 3 - The cabinet reflects the real game (Priority: P1)

Around the field, the portal shows the real game: score, lives and level update as they change;
Pausa, Pantalla completa and Reiniciar act on the real game; the game is silent, so there is no
"Sonido" button; the controls panel and loading tip describe this game.

**Why this priority**: Without it the game looks pasted in (wrong controls, a pause that does not
stop the asteroids).

**Independent Test**: During a game, take a hit and finish wave 1, and check that lives, level and
score change at once on desktop and mobile; then try each cabinet button.

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** score, lives or level change, **Then** the portal shows
   the new values immediately (desktop "VIDAS" and "NIVEL" panels; mobile hearts and level), and
   no lines indicator is shown.
2. **Given** a game in progress, **When** the player presses P, Escape or "Pausa", **Then**
   everything freezes and the "PAUSA" overlay appears; "Continuar" resumes from the same position;
   paused time never moves anything and does not count towards the wave, shield, recovery or fire
   timers.
3. **Given** any moment after loading, **When** the player presses "Reiniciar", **Then** a new game
   starts as in User Story 1 scenario 1.
4. **Given** the play screen and the detail page, **When** the player reads the controls panel,
   **Then** it shows exactly 3 rows: keys "← ↑ ↓ →" with "Mover la nave (o W A S D)"; "ESPACIO"
   with "Disparar (mantener)"; "X" and "P" with "Escudo · Pausa"; the in-game panel shows "← ↑ ↓ →
   · WASD mover", "ESPACIO disparar", "X escudo · P pausa"; and the loading tip reads "Consejo: el
   escudo (X) se recarga recogiendo chatarra."
5. **Given** the play screen, **When** the player uses "Pantalla completa", **Then** the whole
   field stays visible, sharp and undistorted.
6. **Given** the game draws the field, **Then** it draws no text: the multiplier is shown as up to
   five lit dots and the shield charge as a five-segment bar; pause, game over and victory are
   portal overlays; its colours fit the portal's dark neon look.
7. **Given** the play screen of Cometa Loca, **Then** the cabinet shows no "Sonido" button.

---

### User Story 4 - Scores, records and leaderboards (Priority: P1)

When the game ends, the portal shows its GAME OVER or victory screen, or the initials entry when
the score qualifies (beats this browser's best or enters the all-time top 10), and saves the score.
The "Cometa Loca" leaderboard appears on its detail page, in the play screen's record area and in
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
   (Cometa Loca) or the global records, **Then** they appear with the periods Hoy / Semana / Mes /
   Histórico; with no scores the empty state "Aún no hay récords. ¡Pon el primero!" shows instead
   of "próximamente".
4. **Given** the scoring cap, **Then** a saved score of 17.550 is accepted and 17.560 or a score
   that is not a multiple of 10 is rejected.

---

### User Story 5 - Play on a phone (Priority: P2)

On a 390 px-wide touch screen the player can play a whole game with the touch pad only.

**Why this priority**: The portal is mobile-first; the game must be fully playable by touch.

**Independent Test**: On a 390×844 touch screen, start a game and finish wave 1 without keyboard
or mouse, using the shield once.

**Acceptance Scenarios**:

1. **Given** the mobile play screen, **Then** the touch pad shows ◀ ▲ ▼ ▶, A and B.
2. **Given** a game in progress, **When** the player holds ◀, ▲, ▼ or ▶, **Then** the ship moves
   that way while held and stops on release.
3. **Given** a game in progress, **When** the player holds A, **Then** the ship fires as with held
   Space until A is released.
4. **Given** the shield gauge is full, **When** the player taps B, **Then** the shield activates as
   with X.
5. **Given** the mobile play screen at 390×844, **Then** the whole field and the touch pad are
   visible at the same time, with the field undistorted.
6. **Given** the detail page on mobile, **Then** the touch sentence reads "Táctil: cruceta para
   mover, mantén A para disparar, B escudo."

---

### User Story 6 - Catalog and home content stay coherent (Priority: P2)

Cometa Loca is the home page's featured game and appears in the home "Top 5"; its sample numbers
must be possible scores of the real game.

**Why this priority**: A featured record of 1.284.550 for a game whose maximum is 17.550 would
contradict the real leaderboard.

**Independent Test**: Open the home page and the Cometa Loca detail page and check the values
below.

**Acceptance Scenarios**:

1. **Given** the home page, **Then** the featured game's "Récord global" shows 12.480 and the
   description reads: "Un cometa se partió en mil pedazos y todos vienen hacia tu nave. Cada ola
   acelera el ritmo; cada fragmento de chatarra recogido sube el multiplicador y carga el escudo.
   Pierdes una vida por impacto: tienes tres. Aguanta seis olas y ganas."
2. **Given** the home "Top 5", **Then** the order is luzbel.exe · Robo Rumba · 742.110,
   moxie · Bloques Bravos · 456.900, zeppo_77 · Puño Neón · 312.000, nia.pix · Galaxia Chicle ·
   204.880, kaiser_88 · Cometa Loca · 15.880.
3. **Given** a detail page's sample achievements, **Then** "Leyenda" reads "Supera 15.000 pts";
   the other three achievements are unchanged.
4. **Given** the catalog card, **Then** name, address, category, badge "HOT", difficulty, players,
   duration and tagline are unchanged.

---

### User Story 7 - The other games keep working (Priority: P1)

Adding a fourth game must not change Ladrillazo, Bloques Bravos, La Culebrita or the demo games.

**Why this priority**: A regression in an existing real game would be worse than not having the
new one.

**Independent Test**: Re-run the quickstart scenarios of features 002/004, 005 and 006 after the
change.

**Acceptance Scenarios**:

1. **Given** the Ladrillazo, Bloques Bravos and La Culebrita play screens, **When** their
   quickstart scenarios are run, **Then** they all pass unchanged.
2. **Given** any remaining demo-mode game, **When** its play screen is opened, **Then** the demo
   behaves as before.

### Edge Cases

- **Key held while the game starts or resumes**: the Space press used for "PRESS START" or
  "Continuar" must not fire a shot; it may start firing only if Space is still held after the game
  is running.
- **Window loses focus or the tab is hidden**: held movement and fire are released; the portal
  pauses on a hidden tab as today.
- **Touch button released outside the button** (finger slides off): that movement or fire stops.
- **Keyboard A vs. touch A**: on the keyboard, A moves left (W A S D); on the touch pad, A fires.
  The controls copy keeps these apart (desktop rows vs. touch sentence).
- **Opposite directions held** (← and → together): they cancel on that axis.
- **Shield and recovery**: while shielded or recovering, asteroids cannot harm the ship; only the
  shield breaks asteroids it touches (recovery alone lets them pass through). Scrap can be
  collected in both states and keeps charging the gauge, which can refill during the shield.
- **Shield pressed with a partial gauge, or while already active**: nothing happens.
- **Asteroids leaving the bottom**: no points and no penalty. **Scrap leaving the bottom**: no
  points and the chain resets.
- **Several hits in the same instant**: only one life is lost; recovery starts at once.
- **Losing the last life exactly when wave 6 ends**: the hit happens first; the game is lost and no
  wave or life bonus is added.
- **Final moment (1 s after the last hit or the win)**: input is ignored, nothing spawns and the
  score cannot change; pausing freezes it and resuming continues it; "Reiniciar" during it starts a
  fresh game and the ended game reports nothing.
- **Wave change**: objects from the previous wave keep falling at their own speed; the 2 quiet
  seconds at the end of each wave give the player a short breather.
- **Reduced motion requested**: nothing blinks or flashes: the recovering ship is drawn at half
  opacity instead of blinking, the final moment shows the ship in solid red (lost) or gold (won)
  for the second, and the starfield does not scroll. Falling objects and the ship's movement are
  gameplay and do not change.
- **Leaderboard service unavailable**: the same "no disponible" states and save retry as the other
  real games; the game itself is unaffected.

## Requirements _(mandatory)_

### Functional Requirements

**Cometa Loca game**

- **FR-001**: The field MUST be 800×600 (4:3), drawn undistorted, filling the game screen on
  desktop, mobile and full screen (4:3 everywhere).
- **FR-002**: The ship MUST start centred near the bottom, move freely in eight directions at a
  constant speed of about 360 pixels per second, and stay fully inside the field.
- **FR-003**: Holding fire MUST shoot straight up once every 160 ms with at most 4 of the ship's
  shots on screen; a shot disappears when it hits an asteroid or leaves the top.
- **FR-004**: Asteroids MUST come in three sizes that need 1, 2 and 3 hits and are worth 10, 20 and
  30 points × the multiplier when broken by shots. They fall straight down, never split, never
  wrap around the field, and are drawn as irregular filled neon shapes.
- **FR-005**: Scrap MUST fall straight down, be collected by touching the ship, be worth 10 × the
  multiplier before it is added to the chain, add 1 to the chain and fill 1 shield segment (max
  5).
- **FR-006**: The multiplier MUST be min(1 + ⌊chain / 2⌋, 5). The chain MUST reset to 0 when the
  ship is hit or a piece of scrap leaves the bottom uncollected. The chain carries over between
  waves.
- **FR-007**: The shield gauge MUST have 5 segments and start full. With a full gauge, the shield
  input activates a 2-second shield and empties the gauge; asteroids touching the shield break
  without points. Otherwise the input does nothing.
- **FR-008**: The player MUST start with 3 lives and gain none. A hit (an asteroid touching the
  unshielded, non-recovering ship) MUST remove 1 life, break that asteroid without points, reset
  the chain and start a 2-second recovery during which asteroids cannot harm the ship.
- **FR-009**: The game MUST run 6 waves of 30 seconds each, following User Story 2: exact counts
  per wave (9 + 3n asteroids, one third of each size; 4 + n scrap), spawning only in the first 28
  seconds, random horizontal positions, fall speed 120 + 30 × (n − 1) px/s. The level shown is the
  current wave.
- **FR-010**: Completing wave n MUST add 100 × n points (not multiplied). Completing wave 6 MUST
  also add 500 per remaining life and end the game as a win.
- **FR-011**: The game MUST end as lost when the last life is lost. Before reporting either
  outcome it MUST show a 1-second final moment without text (lost: the ship explodes in red; won:
  the ship flashes gold), during which no input has any effect and the score cannot change; pause
  and "Reiniciar" still work. It MUST then report its final score and the outcome once per game.
- **FR-012**: The game MUST draw an original look with the portal's neon palette: a pink triangular
  ship with glow, cyan and violet filled asteroids, rotating gold scrap, lime shots, a cyan shield
  circle, a slowly scrolling starfield, the multiplier as up to 5 lit dots and the shield gauge as
  a 5-segment bar. It MUST draw no text and use no third-party art.
- **FR-012a**: When the device requests reduced motion, the game MUST NOT blink or flash and the
  starfield MUST NOT scroll (Edge Cases); gameplay motion is unchanged.
- **FR-013**: Keyboard: arrows and W A S D held move; Space held fires (default browser scrolling
  prevented); X pressed activates the shield (no repeat). P, Escape, "PRESS START" and pause belong
  to the portal as for the other real games.
- **FR-014**: Touch: ◀ ▲ ▼ ▶ held move; A held fires; B tapped activates the shield. A on "PRESS
  START" starts the game, as for the other real games.
- **FR-015**: Pause MUST freeze movement, input and every timer; on resume no paused time is
  simulated. "Reiniciar" starts a fresh game. The game is silent; the cabinet MUST hide the
  "Sonido" button for it.
- **FR-016**: The game MUST load nothing that can fail (everything is drawn), so the "NO SE PUDO
  CARGAR EL JUEGO" screen never appears for it; loading MUST still pass through the loading screen
  to "PRESS START".
- **FR-017**: The stats area MUST show score, lives and level (no lines).

**Catalog and copy**

- **FR-018**: The existing catalog entry "Cometa Loca" (address `cometa-loca`, "Shooter") MUST
  become a real game that accepts scores, keeping its name, address, category, badge "HOT",
  difficulty, players, duration and taglines. Its description MUST be the one in User Story 6
  scenario 1, its sample record 12.480, and its controls copy the one in User Story 3 scenario 4
  and User Story 5 scenario 6. All new copy is Spanish (arcade terms only from the closed list).
- **FR-019**: The detail-page controls panel MUST keep at most 3 rows. No graphics credit line is
  shown for this game.
- **FR-020**: Sample values that represent Cometa Loca scores MUST be possible scores (≤ 17.550 and
  multiples of 10): the catalog record (12.480) and the home "Top 5" row (15.880, moved to 5th
  place with the other rows moving up one place, User Story 6 scenario 2). The sample achievement
  "Leyenda" MUST read "Supera 15.000 pts".

**Leaderboard**

- **FR-021**: The leaderboard list of games that accept scores MUST include Cometa Loca with a
  maximum of 17.550 and a step of 10, added as a new versioned database change; the scoring rules,
  validation and leaderboard access stay unchanged.
- **FR-022**: Leaderboards, record, personal best and the initials flow MUST work for Cometa Loca
  on the detail page, the play screen and Rankings, with the same states as the other real games.

**Other games**

- **FR-023**: Ladrillazo, Bloques Bravos, La Culebrita and the demo games MUST behave exactly as
  before (User Story 7). The shared play screen needs no change for this game.

### Key Entities

- **Game (catalog entry)**: Cometa Loca, existing demo entry in Shooter, now a real game with its
  own controls copy, description and sample record.
- **Real game definition**: 4:3 on mobile and desktop; touch ◀ ▲ ▼ ▶ held, A held, B tapped; A
  labelled "A · disparar"; stats: lives and level; silent; no notices; no credit.
- **Game stats**: score, lives (3 → 0) and level (wave 1–6).
- **Wave**: number n (1–6), 30 seconds, 9 + 3n asteroids (one third per size), 4 + n scrap, fall
  speed 120 + 30 × (n − 1).
- **Accepted game (leaderboard)**: slug `cometa-loca`, maximum score 17.550, score step 10.
- **Score**: as in feature 004 (initials, score, player, time); unchanged.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A player can go from the Cometa Loca detail page to a moving ship in under 10
  seconds, and finish wave 1 with keyboard only on desktop and touch only at 390 px.
- **SC-002**: 100% of the Ladrillazo, Bloques Bravos and La Culebrita quickstart scenarios still
  pass.
- **SC-003**: Every key and touch action in the controls copy does what it says; no copy mentions a
  feature the game lacks.
- **SC-004**: A qualifying score is visible on the detail page leaderboard, the play screen and
  Rankings within one reload after saving.
- **SC-005**: A score of 17.550 is accepted when saved; no game can produce a higher score, and
  every score is a multiple of 10.
- **SC-006**: At 390×844 the whole field and the touch pad are visible together; at 1440 px the
  detail page stays within 1440 px wide.
- **SC-007**: No English text appears in the new UI outside "PRESS START", "GAME OVER" and "INSERT
  COIN TO CONTINUE".
- **SC-008**: The game contains no third-party images; everything on the field is drawn by the
  game.
- **SC-009**: A whole won game lasts 3 minutes of play (plus the 1-second final moment).
- **SC-010**: With reduced motion requested, nothing on the field blinks or flashes and the
  starfield stays still during a whole game.

## Assumptions

- The game is an original design in the dodge-and-shoot genre; its mechanics (a ship, falling
  rocks, shots, a shield) are common to the genre. Its comet-and-scrap theme, scrap chain
  multiplier, scrap-charged shield and look are its own, and it avoids the signature traits of
  classic asteroid games (rocks that split, screen wrap, a rotating thrust ship).
- `max_score` 17.550 is a strict upper bound, because every wave has fixed counts and the game
  ends after wave 6: 117 asteroids (39 per size) are worth at most 39 × (10 + 20 + 30) × 5 =
  11.700; 45 pieces of scrap at most 45 × 10 × 5 = 2.250; wave bonuses 100 × (1 + … + 6) = 2.100;
  remaining lives at most 3 × 500 = 1.500. Total 17.550. It cannot actually be reached (the first
  pieces are always worth ×1), but no game can exceed it. Every increment is a multiple of 10, so
  `score_step` is 10. Cheating below the cap is the accepted risk, as in feature 004. A tighter
  bound for real play is about 16.870 (wave 1 brings only 5 pieces of scrap, so its asteroids are
  worth at most ×3, and the first 8 pieces of scrap are worth less than ×5); sample values (FR-020)
  stay below it.
- Asteroids broken by the shield, by hitting the ship or leaving the bottom add nothing, so they do
  not affect the cap.
- Spawn positions and timing within each wave are random; only the counts per wave are fixed.
  Nothing needs to be reproducible.
- The sample achievements on the detail page are shared by every game and are sample content; only
  the "Leyenda" threshold changes.
- Changes to the leaderboard seam, the database functions, the shared play screen, player
  accounts, sound, a "OLA N" notice and other games are out of scope.
- The database change is developed locally, reviewed in the pull request and only then applied to
  the remote project.

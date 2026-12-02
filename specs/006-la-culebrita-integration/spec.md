# Feature Specification: La Culebrita Integration (original snake game with leaderboard)

**Feature Branch**: `006-la-culebrita-integration`

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "[add-game] Integrar La Culebrita (la-culebrita) como juego real con
leaderboard. Origen: diseño original (no hay juego de referencia). Género serpiente: cuadrícula
de 20×15 celdas (4:3); la culebra empieza con 3 celdas, cada fruta la alarga; chocar con una
pared o consigo misma termina la partida; llenar el tablero gana. Cada 10 frutas, una fruta
dorada de 5 s que vale 50. Nivel = 1 + ⌊frutas/10⌋ (máx. 10), más rápido por nivel; mantener
ESPACIO / A acelera sin puntos extra. Arte original dibujado, sin texto, sin recursos, sin
sonido. Catálogo: nueva entrada, Clásicos. Motor: contrato v2 de 005, encaja tal cual. Controles
≤ 3 filas. Puntuación: fruta 10 × nivel, dorada 50; max_score 26650, score_step 10. Los sprites
de public/games/snake-assets/ (Google Snake) no se usan y la carpeta se elimina. Fuera de
alcance: otros juegos, cuentas, cambios en lib/leaderboard.ts o en las funciones SQL, sonido."

**Scope note**: There is no source game. La Culebrita is an original game in the snake genre,
designed for the portal: its own name, its own drawn neon look and its own twist (a golden fruit
that appears for 5 seconds every 10 fruits). It becomes the portal's third real game, as a new
catalog entry in "Clásicos", with saved scores and leaderboards exactly like Ladrillazo and
Bloques Bravos (features 002, 004 and 005). The shared play screen already supports several
games since feature 005; the only change it needs is letting a game hold the touch pad's A
button (today A can only be tapped), without changing how A works in the other games. The fruit images the user
first supplied (`public/games/snake-assets/`) come from another company's snake game and are not
used; the game draws its own art.

## Clarifications

### Session 2026-12-02

- Q: When the player presses "PRESS START", does the snake start moving at once or wait for the
  first direction? → A: It starts moving right at once, at the level's speed (as the other real
  games, "PRESS START" means the game is running).
- Q: Does the game end the instant the snake crashes or fills the board, or after a short final
  moment? → A: After a 1-second final moment drawn without text: on a crash the snake stops and
  its head flashes red; on a win the whole snake flashes gold. Only then does the game report its
  end and the portal shows its screen. Pause and "Reiniciar" still work during that second.
- Q: With "reduced motion" requested by the device, what replaces the golden fruit's blinking and
  the final flash? → A: Nothing blinks or flashes: the golden fruit fades to half opacity for its
  last 1.5 s, and in the final moment the head (crash) or the whole snake (win) stays solid red
  or gold for the second. The snake's movement is gameplay and does not change.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Play La Culebrita for real (Priority: P1)

A visitor finds "La Culebrita" in the catalog, opens its detail page, presses "Jugar" and lands
on the play screen. After the loading screen and "PRESS START", a 20×15 grid appears with a
short snake and one fruit. The snake moves on its own; the player steers it to eat fruit, which
makes it longer and, every 10 fruits, faster. The game ends when the snake hits a wall or its own
body, or is won when the snake fills the whole board.

**Why this priority**: It is the feature's purpose: a third real, playable game in the portal.

**Independent Test**: On a desktop browser, start a game: the snake moves and turns with the
arrow keys, eating fruit adds points and length, the 10th fruit raises the level and makes it
faster and brings a golden fruit, and hitting a wall ends the game.

**Acceptance Scenarios**:

1. **Given** the play screen is open, **When** loading finishes and the player starts, **Then**
   the grid shows a 3-cell snake in the left half of the board that immediately starts moving
   right (no waiting for a first key), one fruit on a free cell, 0 points and level 1.
2. **Given** the snake is moving, **When** the player presses ←, ↑, ↓ or → (or A, W, S, D),
   **Then** the snake turns that way on its next step; a turn to the opposite direction (a 180°
   turn) and a turn to the current direction are ignored.
3. **Given** the player presses two turns quickly (e.g. ↑ then ←) within one step, **Then** both
   are applied on consecutive steps, in order; at most 2 turns are kept waiting, further presses
   in that step are ignored.
4. **Given** the snake's head reaches the fruit, **When** it eats it, **Then** the snake grows by
   one cell, the score increases by 10 × the current level, and a new fruit appears on a random
   free cell.
5. **Given** the player has eaten 10, 20, 30… fruits, **When** that fruit is eaten, **Then** the
   level rises by 1 (up to level 10) and the snake moves faster: one step every 160 ms at level
   1, 10 ms less per level, down to 70 ms at level 10.
6. **Given** the 10th, 20th, 30th… fruit was just eaten, **Then** a golden fruit appears on a
   random free cell for 5 seconds of play; eating it adds 50 points and does not make the snake
   longer; if not eaten in time, it disappears. It blinks during its last 1.5 seconds.
7. **Given** the snake is moving, **When** the player holds Space, **Then** the snake moves twice
   as fast while it is held; releasing Space returns to the level's speed; points are not
   affected.
8. **Given** the snake's next step leaves the grid or enters a cell of its own body, **When** it
   moves, **Then** the snake stops (no lives), its head flashes red for 1 second, and then the
   game ends and hands its final score to the portal.
9. **Given** the snake eats a fruit and then occupies all 300 cells, **When** that happens,
   **Then** the whole snake flashes gold for 1 second, and then the game ends as a win and hands
   its final score to the portal.

---

### User Story 2 - The cabinet reflects the real game (Priority: P1)

Around the grid, the portal shows the real game: score and level update as they change; there is
no lives or lines indicator; Pausa, Pantalla completa and Reiniciar act on the real game; the
game is silent, so there is no "Sonido" button; the controls panel and loading tip describe this
game.

**Why this priority**: Without it the game looks pasted in (a demo lives counter, wrong controls,
a pause that doesn't stop the snake).

**Independent Test**: During a game, eat 10 fruits and check that score and level change at once
on desktop and mobile; then try each cabinet button.

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** score or level change, **Then** the portal shows the
   new values immediately (desktop side panels and mobile HUD), and no lives or lines indicator
   is shown for this game.
2. **Given** a game in progress, **When** the player presses P, Escape or "Pausa", **Then** the
   snake freezes and the "PAUSA" overlay appears; "Continuar" resumes from the same position; the
   time spent paused never moves the snake and does not count towards the golden fruit's 5
   seconds.
3. **Given** any moment after loading, **When** the player presses "Reiniciar", **Then** a new
   game starts with a 3-cell snake, 0 points and level 1.
4. **Given** the play screen and the detail page, **When** the player reads the controls panel,
   **Then** it shows exactly 3 rows: keys "← ↑ ↓ →" with "Girar (o W A S D)"; "ESPACIO" with
   "Acelerar (mantener)"; "P" with "Pausa"; the in-game panel shows "← ↑ ↓ → · WASD girar", "ESPACIO acelerar",
   "P pausa"; and the loading tip reads "Consejo: la fruta dorada dura 5 segundos; no te la
   juegues contra la pared."
5. **Given** the play screen, **When** the player uses "Pantalla completa", **Then** the whole
   grid stays visible, sharp and undistorted.
6. **Given** the game draws the grid, **Then** it draws no text (pause, game over, victory and
   any notice are portal overlays), and its colours fit the portal's dark neon look.
7. **Given** the play screen of La Culebrita, **Then** the cabinet shows no "Sonido" button.

---

### User Story 3 - Scores, records and leaderboards (Priority: P1)

When the game ends, the portal shows its GAME OVER or victory screen, or the initials entry when
the score qualifies (beats this browser's best or enters the all-time top 10), and saves the
score. The "La Culebrita" leaderboard appears on its detail page, in the play screen's record
area and in Rankings, exactly as for the other real games.

**Why this priority**: The integration's promise is "real game with leaderboard"; it reuses the
existing leaderboard seam without changes.

**Independent Test**: Play a game that qualifies, enter initials, and check that the score
appears on the detail page leaderboard, as the play screen's record or personal best, and in
Rankings (global and per game).

**Acceptance Scenarios**:

1. **Given** a finished game whose score qualifies, **When** the game ends, **Then** the
   "¡NUEVO RÉCORD!" initials screen appears, and saving shows its saving / saved / error-retry
   states as for the other real games.
2. **Given** a lost game that does not qualify, **When** the game ends, **Then** the "GAME OVER"
   screen shows the final score; **Given** a won game that does not qualify, **Then** the
   "¡VICTORIA!" screen shows it.
3. **Given** saved scores exist, **When** the player opens the detail page, Rankings "Por juego"
   (La Culebrita) or the global records, **Then** they appear with the periods Hoy / Semana /
   Mes / Histórico; with no scores the empty state "Aún no hay récords. ¡Pon el primero!" shows
   instead of "próximamente".
4. **Given** a perfect game (board filled, every golden fruit eaten), **Then** its score is
   exactly 26.650 and saving it succeeds.

---

### User Story 4 - Play on a phone (Priority: P2)

On a 390 px-wide touch screen the player can play a whole game with the touch pad only.

**Why this priority**: The portal is mobile-first, but snake is easier with a keyboard.

**Independent Test**: On a 390×844 touch screen, start a game and eat at least 10 fruits without
keyboard or mouse.

**Acceptance Scenarios**:

1. **Given** the mobile play screen, **Then** the touch pad shows ◀ ▲ ▼ ▶ and A, and no B.
2. **Given** the snake is moving, **When** the player taps ◀, ▲, ▼ or ▶, **Then** the snake turns
   that way, with the same rules as the keyboard (180° ignored, at most 2 waiting turns).
3. **Given** the snake is moving, **When** the player holds A, **Then** it moves twice as fast
   until A is released.
4. **Given** the mobile play screen at 390×844, **Then** the whole grid and the touch pad are
   visible at the same time, with the grid undistorted.
5. **Given** the detail page on mobile, **Then** the touch sentence reads "Táctil: cruceta para
   girar, mantén A para acelerar."

---

### User Story 5 - The other games keep working (Priority: P1)

Adding a third game must not change Ladrillazo, Bloques Bravos or the demo games.

**Why this priority**: A regression in an existing real game would be worse than not having the
new one.

**Independent Test**: Re-run the Ladrillazo and Bloques Bravos quickstart scenarios (features 002,
004 and 005) after the change.

**Acceptance Scenarios**:

1. **Given** the Ladrillazo and Bloques Bravos play screens, **When** their quickstart scenarios
   are run, **Then** they all pass unchanged.
2. **Given** any demo-mode game, **When** its play screen is opened, **Then** the demo behaves as
   before.

### Edge Cases

- **Key held while the game starts or resumes**: the Space press used for "PRESS START" or
  "Continuar" must not count as a turn; it may start acceleration only if still held after the
  game is running.
- **Window loses focus or the tab is hidden**: acceleration (held Space or A) is released and
  waiting turns are cleared; the portal pauses on a hidden tab as today.
- **Touch button A released outside the button** (finger slides off): acceleration stops.
- **Fast double turn into itself** (e.g. moving right, pressing ↑ then ← within one step): each
  waiting turn is checked against the direction before it, so ↑ then ← is accepted and the snake
  makes a U-turn over two steps; ← alone is ignored.
- **Head moving into the cell the tail is leaving**: allowed (the tail moves away in the same
  step), unless the snake is eating on that step and its tail stays.
- **Golden fruit and normal fruit**: they never share a cell, and neither appears on the snake.
  If there is no free cell for the golden fruit, it does not appear (its points are lost).
- **Final moment (1 s after a crash or a win)**: turns and acceleration are ignored and the
  golden fruit timer stops; pausing freezes the final moment and resuming continues it;
  "Reiniciar" during it starts a fresh game and the ended game reports nothing.
- **Golden fruit timer**: counts only game time; pause stops it; acceleration does not shorten
  it.
- **No free cell for a new fruit**: when the snake fills all 300 cells, that is the win. If a
  golden fruit holds the only free cell left, the golden fruit disappears (its points are lost)
  and the new normal fruit takes that cell, so a normal fruit is always on the board until the
  win. This cannot raise the maximum score.
- **Level 10**: speed stops increasing; fruits keep giving 100 points; golden fruits keep
  appearing every 10 fruits.
- **Level boundary**: the 10th fruit is worth 10 × 1 (the level before eating it); the level then
  becomes 2.
- **Leaderboard service unavailable**: the same "no disponible" states and save retry as the other
  real games; the game itself is unaffected.
- **Left-hand key A vs. touch button A**: on the keyboard, A turns left (WASD); on the touch pad,
  A accelerates. The controls copy keeps these apart (desktop rows vs. touch sentence).

## Requirements _(mandatory)_

### Functional Requirements

**La Culebrita game**

- **FR-001**: The board MUST be a grid of 20 columns × 15 rows (4:3), drawn undistorted, filling
  the game screen on desktop, mobile and full screen (4:3 everywhere).
- **FR-002**: The snake MUST start with 3 cells in the left half of the middle row, heading
  right, and move one cell per step. The step time MUST be 160 ms at level 1, 10 ms shorter per
  level, 70 ms at level 10, and half of that while acceleration is held.
- **FR-003**: Turns MUST follow User Story 1 scenarios 2–3: 180° and same-direction turns are
  ignored, each waiting turn is checked against the one before it, and at most 2 turns wait.
- **FR-004**: Exactly one normal fruit MUST be on the board at any time during play, on a random
  free cell. Eating it grows the snake by one cell and adds 10 × the level before eating.
- **FR-005**: Level MUST be 1 + ⌊fruits eaten / 10⌋, capped at 10 (only normal fruits count).
- **FR-006**: After every 10th normal fruit eaten, a golden fruit MUST appear on a random free cell
  for 5 seconds of game time, blinking in its last 1.5 seconds. Eating it adds 50 points without
  growing the snake. A newer golden fruit can only appear after the previous one is gone.
- **FR-006a**: When the device requests reduced motion, the game MUST NOT blink or flash: the
  golden fruit's last 1.5 seconds show it at half opacity instead of blinking, and the final
  moment shows the head (crash) or the snake (win) in solid red or gold instead of flashing. The
  snake's movement is unchanged.
- **FR-007**: The game MUST end as lost when the head leaves the grid or enters its own body, and
  as won when the snake occupies all 300 cells. Before reporting the end it MUST show a 1-second
  final moment without text (crash: the snake stops and its head flashes red; win: the whole
  snake flashes gold), during which no game input (turns, acceleration) has any effect and the score cannot change;
  pause and "Reiniciar" still work. It MUST then report
  its final score and the outcome once per game.
- **FR-008**: The game MUST draw an original look with the portal's neon palette: a dark grid
  with subtle lines, a lime snake with a distinct head showing which way it faces, pink
  pixel-art fruit and a gold fruit. It MUST draw no text and MUST NOT use the images in
  `public/games/snake-assets/` or any other third-party art.
- **FR-009**: Keyboard: arrows and W A S D turn (once per press; OS key repeat does not queue
  extra turns); Space held accelerates (default browser scrolling prevented). P, Escape,
  "PRESS START" and pause belong to the portal as for the other real games.
- **FR-010**: Touch: ◀ ▲ ▼ ▶ tapped turn; A held accelerates; no B. A on "PRESS START" starts the
  game, as for the other real games.
- **FR-011**: Pause MUST freeze movement, input and the golden fruit timer; on resume no paused
  time is simulated. "Reiniciar" starts a fresh game. The game is silent; the cabinet MUST hide
  the "Sonido" button for it.
- **FR-012**: The game MUST load nothing that can fail (everything is drawn), so the "NO SE PUDO
  CARGAR EL JUEGO" screen never appears for it; loading MUST still pass through the loading
  screen to "PRESS START".
- **FR-013**: The stats area MUST show score and level only (no lives, no lines).

**Catalog and copy**

- **FR-014**: The catalog MUST gain a new entry "La Culebrita" (address `la-culebrita`) in
  "Clásicos": 1 jugador, dificultad Media, duración 3–10 min, badge "NUEVO", with a Spanish
  tagline, short mobile tagline and description that mention growing with each fruit, the golden
  fruit and winning by filling the board. It accepts scores. Its controls copy is the one in
  User Story 2 scenario 4 and User Story 4 scenario 5. All new copy is Spanish (arcade terms
  only from the closed list).
- **FR-015**: The detail-page controls panel MUST keep at most 3 rows. No graphics credit line is
  shown for this game.
- **FR-016**: Sample catalog values that represent scores for this game (catalog record, any home
  top list entry) MUST not exceed 26.650.
- **FR-017**: The folder `public/games/snake-assets/` MUST be removed; the game ships no asset
  files.

**Leaderboard**

- **FR-018**: The leaderboard list of games that accept scores MUST include La Culebrita with a
  maximum of 26.650 and a step of 10, added as a new versioned database change; the scoring
  rules, validation and leaderboard access stay unchanged.
- **FR-019**: Leaderboards, record, personal best and the initials flow MUST work for La
  Culebrita on the detail page, the play screen and Rankings, with the same states as the other
  real games.

**Other games**

- **FR-020**: Ladrillazo, Bloques Bravos and the demo games MUST behave exactly as before (User
  Story 5).

### Key Entities

- **Game (catalog entry)**: La Culebrita, new, Clásicos, real game with its own controls copy.
- **Real game definition**: as in feature 005 — 4:3 on mobile and desktop; touch ◀ ▲ ▼ ▶ tapped
  and A held; stats: level; silent; no notices; no credit.
- **Game stats**: score and level.
- **Accepted game (leaderboard)**: slug `la-culebrita`, maximum score 26.650, score step 10.
- **Score**: as in feature 004 (initials, score, player, time); unchanged.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A player can go from the La Culebrita detail page to a moving snake in under 10
  seconds, and eat 10 fruits with keyboard only on desktop and touch only at 390 px.
- **SC-002**: 100% of the Ladrillazo and Bloques Bravos quickstart scenarios still pass.
- **SC-003**: Every key and touch action in the controls copy does what it says; no copy mentions
  a feature the game lacks.
- **SC-004**: A qualifying score is visible on the detail page leaderboard, the play screen and
  Rankings within one reload after saving.
- **SC-005**: A score of exactly 26.650 is accepted when saved; no game can produce a higher
  score, and every score is a multiple of 10.
- **SC-006**: At 390×844 the whole grid and the touch pad are visible together; at 1440 px the
  detail page stays within 1440 px wide.
- **SC-007**: No English text appears in the new UI outside "PRESS START", "GAME OVER" and
  "INSERT COIN TO CONTINUE".
- **SC-008**: The game contains no third-party images; everything on the grid is drawn by the
  game.
- **SC-009**: With reduced motion requested, nothing on the grid blinks or flashes during a whole
  game, including the golden fruit's end and the final moment.

## Assumptions

- The game is an original design in the snake genre; the genre's mechanics (a growing snake,
  fruit, walls) are common to many games. Its name, look and golden-fruit twist are its own.
- `max_score` 26.650 is derived exactly, because the game can be won: the board has 300 cells
  and the snake starts with 3, so at most 297 normal fruits are eaten. Fruits 1–10 are worth 10,
  11–20 are worth 20, … 81–90 are worth 90 (levels 1–9: 100 × (1 + … + 9) = 4.500), and the
  remaining 207 fruits are worth 100 each (20.700). Golden fruits appear after fruits 10, 20, …
  290, at most 29 of them, worth 1.450. Total 4.500 + 20.700 + 1.450 = 26.650. Every increment is
  a multiple of 10, so `score_step` is 10. Cheating below the cap is the accepted risk, as in
  feature 004.
- Acceleration is a comfort and risk option only; it changes no score, so it does not affect
  `max_score`.
- Fruit positions are random; nothing about them needs to be reproducible.
- Changes to the leaderboard seam, the database functions, player accounts, sound and other
  games are out of scope. The shared play screen changes only so that A can be held (FR-010).
- The database change is developed locally, reviewed in the pull request and only then applied
  to the remote project.

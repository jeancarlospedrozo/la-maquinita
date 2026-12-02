# Feature Specification: Bloques Bravos Integration (real falling-blocks game with leaderboard)

**Feature Branch**: `005-bloques-bravos-integration`

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "[add-game] Integrar Bloques Bravos (bloques-bravos) como juego real
con leaderboard. Origen: references/tetris/ (piezas que caen 10×20, 7 piezas estándar + la
«tuerca»; rotación con wall kicks; pieza fantasma; siguiente pieza; nivel cada 10 líneas; sin fin).
Catálogo: actualizar la entrada demo «Bloques Bravos» (Puzzle). Motor: puerto con el contrato de
002, generalizándolo primero (entradas con nombre, aspecto por motor, stats opcionales con líneas,
avisos por motor) sin cambiar Ladrillazo. Controles ≤ 3 filas. Puntuación clásica × nivel, soft
drop +1, hard drop +2; marcador fijo en 999.999 (max out) y max_score 999999, score_step 1. Sin
recursos ni crédito. Fuera de alcance: otros juegos, cuentas, cambios en lib/leaderboard.ts o en
las funciones SQL."

**Scope note**: A complete falling-blocks puzzle game exists as a standalone page in
`references/tetris/` (10×20 board, the 7 standard pieces plus an extra "tuerca" piece, ghost
piece, next-piece preview, levels, endless play). This feature makes it the portal's second real
game, mounted on the existing demo entry "Bloques Bravos" (Puzzle), with saved scores and
leaderboards exactly like Ladrillazo (features 002 and 004). The shared play screen, which today
assumes Ladrillazo's shape (landscape game screen, paddle-style controls, lives), is generalized first
so that both games work; Ladrillazo must behave exactly as before. Every other catalog game keeps
the demo mode.

## Clarifications

### Session 2026-12-02

- Q: ¿Qué forma tiene la pantalla de juego de Bloques Bravos y dónde se ve la siguiente pieza?
  → A: La pantalla mantiene la forma del diseño (4:3 en escritorio, 3:4 en móvil); el juego
  dibuja el tablero 10×20 centrado y la siguiente pieza en una columna lateral dentro de la misma
  pantalla, sin texto.
- Q: La fuente no tiene sonidos, ¿qué pasa con el botón "Sonido" de la cabina? → A: El juego es
  silencioso y la cabina oculta "Sonido" para él; cada juego declara si tiene sonido.
- Q: ¿Cómo se elige cada pieza nueva? → A: Al azar puro, igual que la fuente: cada una de las
  8 piezas (tuerca incluida) tiene probabilidad 1/8 cada vez, sin "bolsa".

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Play Bloques Bravos for real (Priority: P1)

A visitor opens the "Bloques Bravos" detail page, presses "Jugar" and lands on the play screen.
After the loading screen and "PRESS START", a tall 10×20 board appears in the cabinet. Pieces
fall from the top; the player moves, rotates and drops them to complete horizontal lines, which
disappear and give points. Every 10 lines the level rises and pieces fall faster. The game
continues until a new piece has no room to appear.

**Why this priority**: It is the feature's purpose: a second real, playable game in the portal.

**Independent Test**: On a desktop browser, start a game and play: pieces fall, move, rotate,
soft- and hard-drop; full lines clear and add points; after 10 lines the level rises; stacking
to the top ends the game.

**Acceptance Scenarios**:

1. **Given** the play screen is open, **When** loading finishes and the player starts, **Then**
   an empty 10×20 board is shown with a falling piece, 0 points, 0 lines and level 1, and the next
   piece is visible.
2. **Given** a piece is falling, **When** the player presses ← or →, **Then** it moves one column
   if there is room; held keys keep moving it.
3. **Given** a piece is falling, **When** the player presses ↑ or X, **Then** it rotates
   clockwise; if the rotation would hit a wall or blocks, it is shifted up to 2 columns sideways
   to fit, and the rotation is ignored if no position fits.
4. **Given** a piece is falling, **When** the player presses ↓, **Then** it moves down one row
   and the score increases by 1; if it cannot move down, it locks.
5. **Given** a piece is falling, **When** the player presses Space, **Then** it drops straight to
   its landing position, locks, and the score increases by 2 per row dropped.
6. **Given** a piece is falling, **Then** a faint copy ("pieza fantasma") shows where it would
   land.
7. **Given** a locked piece completes 1, 2, 3 or 4 lines, **When** they clear, **Then** the rows
   above fall down and the score increases by 100, 300, 500 or 800 multiplied by the current
   level.
8. **Given** the total lines reaches a multiple of 10, **When** the lines clear, **Then** the
   level rises by 1 and pieces fall faster (from one row per second at level 1, 90 ms faster per
   level, down to one row every 100 ms).
9. **Given** the "tuerca" (a 3×3 ring with an empty centre) appears, **When** it locks, **Then**
   its centre stays empty and can only be filled if a later piece fits into it.
10. **Given** a new piece appears overlapping locked blocks, **When** that happens, **Then** the
    game ends and hands its final score to the portal.

---

### User Story 2 - The cabinet reflects the real game (Priority: P1)

Around the board, the portal shows the real game: score, lines and level update as they change;
there is no lives indicator; Pausa, Pantalla completa and Reiniciar act on the real game; the
game is silent, so there is no "Sonido" button;
the controls panel and loading tip describe this game.

**Why this priority**: Without it the game looks pasted in (a demo lives counter, wrong
controls, a pause that doesn't stop the pieces).

**Independent Test**: During a game, clear a line and reach level 2, and check that score, lines
and level change at once on desktop and mobile; then try each cabinet button.

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** score, lines or level change, **Then** the portal shows
   the new values immediately (desktop side panels and mobile HUD), and no lives indicator is
   shown for this game.
2. **Given** a game in progress, **When** the player presses P, Escape or "Pausa", **Then** the
   pieces freeze and the "PAUSA" overlay appears; "Continuar" resumes from the same position and
   the time spent paused never makes a piece fall.
3. **Given** any moment after loading, **When** the player presses "Reiniciar", **Then** a new
   game starts with an empty board, 0 points, 0 lines and level 1.
4. **Given** the play screen and the detail page, **When** the player reads the controls panel,
   **Then** it shows exactly 3 rows: "← → ↓" Mover · bajar rápido; "↑ X P" Rotar · Pausa;
   "ESPACIO" Caída instantánea; the in-game panel shows "← → mover · ↓ bajar", "↑ X rotar",
   "ESPACIO caer · P pausa"; and the loading tip talks about the tuerca's hole.
5. **Given** the play screen, **When** the player uses "Pantalla completa", **Then** the whole
   board and the next piece stay visible, sharp and undistorted.
6. **Given** the game draws the board, **Then** it draws no text (pause, game over and any notice
   are portal overlays), and its colours fit the portal's dark neon look.
7. **Given** the play screen of Bloques Bravos, **Then** the cabinet shows no "Sonido" button;
   Ladrillazo's play screen still shows it and it still mutes Ladrillazo.

---

### User Story 3 - Scores, records and leaderboards (Priority: P1)

When the game ends, the portal shows its GAME OVER screen, or the initials entry when the score
qualifies (beats this browser's best or enters the all-time top 10), and saves the score. The
"Bloques Bravos" leaderboard appears on its detail page, in the play screen's record area and in
Rankings, exactly as Ladrillazo's.

**Why this priority**: The integration's promise is "real game with leaderboard"; it reuses the
existing leaderboard seam without changes.

**Independent Test**: Play a game that qualifies, enter initials, and check that the score
appears on the detail page leaderboard, as the play screen's record or personal best, and in
Rankings (global and per game).

**Acceptance Scenarios**:

1. **Given** a finished game whose score qualifies, **When** the game ends, **Then** the
   "¡NUEVO RÉCORD!" initials screen appears, and saving shows its saving / saved / error-retry
   states as for Ladrillazo.
2. **Given** a finished game that does not qualify, **When** the game ends, **Then** the
   "GAME OVER" screen shows the final score; there is never a "¡VICTORIA!" screen for this game.
3. **Given** saved scores exist, **When** the player opens the detail page, Rankings "Por juego"
   (Bloques Bravos) or the global records, **Then** they appear with the periods Hoy / Semana /
   Mes / Histórico; with no scores the empty state "Aún no hay récords. ¡Pon el primero!" shows
   instead of "próximamente".
4. **Given** the score would pass 999.999, **When** more points are earned, **Then** the score
   stays at 999.999, the game continues, and saving that score succeeds.

---

### User Story 4 - Play on a phone (Priority: P2)

On a 390 px-wide touch screen the player can play a whole game with the touch pad only.

**Why this priority**: The portal is mobile-first, but desktop is the main target for a keyboard
puzzle game.

**Independent Test**: On a 390×844 touch screen, start a game and clear at least one line without
keyboard or mouse.

**Acceptance Scenarios**:

1. **Given** the mobile play screen, **Then** the touch pad shows ◀ ▶ ▲ ▼ and A, and no B.
2. **Given** a piece is falling, **When** the player holds ◀ or ▶, **Then** the piece moves one
   column at once and keeps moving at a steady repeat rate while held.
3. **Given** a piece is falling, **When** the player taps ▲, **Then** it rotates once; **When**
   the player holds ▼, **Then** it keeps soft-dropping (1 point per row); **When** the player taps
   A, **Then** it hard-drops.
4. **Given** the mobile play screen at 390×844, **Then** the whole board and the touch pad are
   visible at the same time, with the board undistorted.
5. **Given** the detail page on mobile, **Then** the touch sentence reads "Táctil: ◀ ▶ mover,
   ▲ rotar, ▼ bajar, A caída instantánea."

---

### User Story 5 - Ladrillazo keeps working exactly as before (Priority: P1)

Generalizing the play screen for a second game must not change Ladrillazo: same landscape game screen,
same controls (◀ ▶ + A, mouse, tap), same lives and level indicators, same launch and
"Nivel N completado" notices, same victory screen.

**Why this priority**: A regression in the first real game would be worse than not having the
second.

**Independent Test**: Re-run the Ladrillazo scenarios of features 002 and 004 (quickstart) after
the change.

**Acceptance Scenarios**:

1. **Given** Ladrillazo's play screen, **When** the 002 and 004 quickstart scenarios are run,
   **Then** they all pass unchanged.
2. **Given** any demo-mode game, **When** its play screen is opened, **Then** the demo behaves as
   before (3:4 placeholder, simulated score and lives).

### Edge Cases

- **Key held while the game starts or resumes**: a Space press used for "PRESS START" or
  "Continuar" must not also hard-drop the first piece.
- **Window loses focus or the tab is hidden**: held keys and held touch buttons are released; the
  portal pauses on a hidden tab as today.
- **Touch button released outside the button** (finger slides off): the held move stops.
- **Rotation next to a wall or the floor**: sideways shifts of up to 2 columns are tried; no
  upward shift; otherwise the rotation is ignored.
- **The I piece and the tuerca at the edges**: their bounding boxes may hang outside the board,
  but no filled cell ever does.
- **Lines cleared that cross a level boundary** (e.g. 4 lines from 8 to 12): the score uses the
  level before the clear, and the level then becomes 2.
- **Score at the cap**: points earned past 999.999 are discarded; lines and level keep
  increasing.
- **Very long game**: speed stops increasing at 100 ms per row (level 11 and above).
- **Leaderboard service unavailable**: the same "no disponible" states and save retry as
  Ladrillazo; the game itself is unaffected.
- **Hard drop right after a piece appears at the top**: allowed; it scores 2 points per row
  dropped.

## Requirements _(mandatory)_

### Functional Requirements

**Shared play screen (generalization first)**

- **FR-001**: The play screen MUST support more than one real game, each declaring: the shape
  of its game screen on mobile and desktop, which touch-pad buttons it uses and whether each is held or tapped, which stats
  it reports, which in-game notices it has, and whether it has sound.
- **FR-002**: The stats area MUST show only the stats a game reports: Ladrillazo shows score,
  lives and level; Bloques Bravos shows score, lines and level (no lives). Demo games keep
  today's stats.
- **FR-003**: The game screen MUST take the shape each real game declares, without distortion,
  on mobile, desktop and full screen: Ladrillazo 4:3 everywhere (as today); Bloques Bravos 4:3 on
  desktop and 3:4 on mobile (the design's demo shape). Demo games keep the 3:4 placeholder on
  mobile and 4:3 on desktop.
- **FR-004**: The touch pad MUST show and wire only the buttons a game declares; held buttons
  send "pressed" and "released", tapped buttons send one press.
- **FR-005**: In-game notices MUST come from the game: Ladrillazo keeps "press to launch" and
  "Nivel N completado"; Bloques Bravos has none.
- **FR-006**: Ladrillazo and the demo games MUST behave exactly as before (User Story 5).

**Bloques Bravos game**

- **FR-007**: The board MUST be 10 columns × 20 rows, drawn undistorted and, together with its
  next-piece column, centred in the game screen, with the 8 pieces of the source (I, O, T, S, Z, J, L and the tuerca), each new piece picked independently
  with probability 1/8 (no "bag"), each with its own colour, and the tuerca drawn with a decorative centre mark per block.
- **FR-008**: Movement, clockwise rotation with sideways shifts [0, −1, +1, −2, +2], soft drop,
  hard drop, ghost piece, line clearing, levels and fall speed MUST match the source (User Story
  1 scenarios 2–9).
- **FR-009**: The player MUST always see the next piece while playing. The game draws it in a
  side column inside the game screen, next to the board, without any text.
- **FR-010**: Score MUST follow: lines cleared at once 1/2/3/4 → 100/300/500/800 × level; soft
  drop +1 per row; hard drop +2 per row. The score MUST never exceed 999.999: points past it are
  discarded and the game goes on.
- **FR-011**: The game MUST end when a new piece overlaps locked blocks on appearing; it MUST
  never end by winning. It MUST report its final score once per game.
- **FR-012**: Keyboard: ← → move (repeat while held), ↓ soft drop (repeat while held), ↑ and X
  rotate (once per press; a held key does not repeat), Space hard drop (no repeat, and default browser scrolling prevented). P, Escape,
  "PRESS START" and pause belong to the portal as for Ladrillazo. The source's light/dark theme
  toggle (T) and its own pause, overlay and HUD are removed.
- **FR-013**: Touch: ◀ ▶ held move with automatic repeat, ▲ tapped rotate, ▼ held soft drop with
  repeat, A tapped hard drop; no B.
- **FR-014**: Pause MUST freeze falling and input; on resume no paused time is simulated.
  "Reiniciar" starts a fresh game. The game is silent; the cabinet MUST hide the "Sonido"
  button for real games that declare no sound (Ladrillazo and demo games keep it).
- **FR-015**: The game MUST load nothing that can fail (blocks are drawn), so the "NO SE PUDO
  CARGAR EL JUEGO" screen never appears for it; loading MUST still pass through the loading
  screen to "PRESS START".

**Catalog and copy**

- **FR-016**: The existing catalog entry "Bloques Bravos" (Puzzle, same name and address) MUST
  become a real game: it accepts scores, and its controls copy is the one in User Story 2
  scenario 4 and User Story 4 scenario 5; the loading tip says the tuerca's hole doesn't fill in,
  so place it where it doesn't cover a line. Its description MUST mention the tuerca. All new
  copy is Spanish (arcade terms only from the closed list).
- **FR-017**: The detail-page controls panel MUST keep at most 3 rows. No graphics credit line is
  shown for this game.
- **FR-018**: Sample catalog values that represent scores for this game (catalog record, home top
  lists) MUST not exceed 999.999.

**Leaderboard**

- **FR-019**: The leaderboard list of games that accept scores MUST include Bloques Bravos with a
  maximum of 999.999 and a step of 1, added as a new versioned database change; the scoring
  rules, validation and leaderboard access stay unchanged.
- **FR-020**: Leaderboards, record, personal best and the initials flow MUST work for Bloques
  Bravos on the detail page, the play screen and Rankings, with the same states as Ladrillazo.

### Key Entities

- **Game (catalog entry)**: Bloques Bravos; gains "real game" status and its own controls copy.
- **Real game definition**: per game, game-screen shape (mobile and desktop), touch buttons used (held or tapped), reported
  stats, in-game notices, whether it has sound, optional credit.
- **Game stats**: score (always), plus optional lives, level and lines.
- **Accepted game (leaderboard)**: slug, maximum score, score step. Bloques Bravos: 999.999,
  step 1.
- **Score**: as in feature 004 (initials, score, player, time); unchanged.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A player can go from the Bloques Bravos detail page to a falling piece in under
  10 seconds, and clear a line with keyboard only on desktop and touch only at 390 px.
- **SC-002**: 100% of the Ladrillazo scenarios from features 002 and 004 still pass.
- **SC-003**: Every key and touch action in the controls copy does what it says; no copy mentions
  a feature the game lacks.
- **SC-004**: A qualifying score is visible on the detail page leaderboard, the play screen and
  Rankings within one reload after saving.
- **SC-005**: A score of exactly 999.999 is accepted when saved; no game can produce a higher
  score.
- **SC-006**: At 390×844 the whole board and the touch pad are visible together; at 1440 px the
  detail page stays within 1440 px wide.
- **SC-007**: No English text appears in the new UI outside "PRESS START", "GAME OVER" and
  "INSERT COIN TO CONTINUE".

## Assumptions

- The source game is used under its stated "uso libre con fines educativos y de práctica"
  licence; it has no image or sound assets, so no credit line is needed. The name "Bloques
  Bravos" and the portal look replace the source's title and styling.
- Keyboard repeat for held keys uses the operating system's key repeat, as in the source; touch
  repeat uses a fixed rate chosen in the plan (similar to typical key repeat).
- `max_score` 999.999 is a cap, not a derivation: an endless game's score grows roughly as
  10·N² + 90·N for N lines cleared only in groups of four, so the cap is about 310 such lines,
  far beyond a normal session. Cheating below the cap is the accepted risk, as in feature 004.
  Ties at 999.999 are ordered by the leaderboard's existing rules.
- Changes to the leaderboard seam, the database functions, player accounts and other games are
  out of scope.
- The database change is developed locally, reviewed in the pull request and only then applied
  to the remote project.

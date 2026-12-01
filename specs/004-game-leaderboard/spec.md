# Feature Specification: Real game leaderboards

**Feature Branch**: `004-game-leaderboard`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "vamos a implementar el leaderboard"

**Scope note**: Today every leaderboard in the portal is sample content: the game detail page's
"Leaderboard", the play screen's global record and personal best, and the "Rankings" page. The
"¡NUEVO RÉCORD!" screen asks for initials, but "Guardar récord" only remembers the score until the
page is reloaded. This feature makes scores real: a finished game can be saved, and the
leaderboards show the saved scores. Player accounts, achievements, tournaments and the catalog's
other sample content (ratings, plays, popularity) are out of scope.

## Clarifications

### Session 2026-12-01

- Q: Los juegos puntúan en unidades distintas; ¿qué muestra la pestaña "Global" de Rankings? → A:
  Una fila por juego con su poseedor del récord. Al aplicarlo, el podio se quita de esta vista
  (los récords de juegos distintos no se pueden ordenar entre sí) y las filas van del récord más
  reciente al más antiguo.
- Q: ¿Qué leaderboard muestran los juegos en modo demo? → A: Un leaderboard vacío de
  "próximamente" hasta que tengan motor real; se quitan sus clasificaciones de ejemplo.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Saving a score at the end of a game (Priority: P1)

A player finishes a game of Ladrillazo. If the score qualifies, the "¡NUEVO RÉCORD!" screen asks
for their three initials. They choose them, press "Guardar récord", and the score is stored for
everyone to see. If saving fails, they are told so in Spanish and can try again without losing the
score.

**Why this priority**: Without saved scores there is nothing real to rank; every other story
depends on this one.

**Independent Test**: Play Ladrillazo until "GAME OVER" with a qualifying score, save it with chosen
initials, reload the page or open it in another browser, and confirm the score is still there.

**Acceptance Scenarios**:

1. **Given** a player ends a game with a score that qualifies, **When** they enter initials and
   press "Guardar récord", **Then** the score is saved with those initials, the game and the date,
   and the screen confirms it before moving to "GAME OVER".
2. **Given** saving fails (no connection, service unavailable), **When** the player presses
   "Guardar récord", **Then** a Spanish error message appears, the score and initials are kept on
   screen, and the player can retry or leave without saving.
3. **Given** a player ends a game with a score that does not qualify, **When** "GAME OVER" is
   shown, **Then** no initials are asked and nothing is saved.
4. **Given** a player is on the initials screen, **When** they leave the game without pressing
   "Guardar récord", **Then** nothing is saved.

---

### User Story 2 - Seeing a game's leaderboard on its detail page (Priority: P1)

A visitor opens a game's detail page and sees its real leaderboard: the best scores for that game,
ordered from highest to lowest, with position, initials and score. The "Hoy", "Semana" and
"Histórico" tabs filter the scores by when they were set.

**Why this priority**: This is where visitors see who is best at a game and what score they need
to beat; it is the main reason to save a score.

**Independent Test**: Save several scores for Ladrillazo on different days (or with seeded data),
open its detail page and check the order and each period tab.

**Acceptance Scenarios**:

1. **Given** a game has saved scores, **When** a visitor opens its detail page, **Then** the
   leaderboard lists the top scores in descending order, with the first three positions in the
   existing gold, cyan and pink colors.
2. **Given** the visitor switches between "Hoy", "Semana" and "Histórico", **When** a tab is
   selected, **Then** only scores set within that period are listed.
3. **Given** a game has no saved scores for the selected period, **When** the leaderboard is shown,
   **Then** a Spanish empty state invites the visitor to set the first record.
4. **Given** the scores cannot be loaded, **When** the detail page is shown, **Then** the rest of
   the page still works and the leaderboard shows a Spanish error state instead of sample data
   presented as real.

---

### User Story 3 - Record and personal best on the play screen (Priority: P2)

When a player opens a game's play screen, the global record shown (score and holder) is the real
best score for that game, and "Tu récord" shows the best score saved from this browser.

**Why this priority**: These figures set the goal for each game; they should match the leaderboard,
but the game is playable without them.

**Independent Test**: Save a score higher than the current record, reopen the play screen and
confirm the new record and holder appear; confirm "Tu récord" matches the best score saved from
the same browser.

**Acceptance Scenarios**:

1. **Given** a game has saved scores, **When** the play screen opens, **Then** the global record
   and its holder's initials match the top of that game's all-time leaderboard.
2. **Given** a player has saved scores from this browser, **When** the play screen opens, **Then**
   "Tu récord" shows the best of them, and their own rows are highlighted ("tú") in the detail
   page leaderboard.
3. **Given** a game has no saved scores yet, **When** the play screen opens, **Then** the record
   area shows a Spanish "sin récord" state instead of an invented value.

---

### User Story 4 - The Rankings page (Priority: P3)

A visitor opens "Rankings" and sees real scores instead of the sample podium and table.

**Why this priority**: The page already exists and looks complete; making it real is valuable but
depends on Stories 1–2.

**Independent Test**: With saved scores for at least one game, open "Rankings" at 390 px and
1440 px and check the podium, table and filters against the saved data.

**Acceptance Scenarios**:

1. **Given** saved scores exist, **When** a visitor opens "Rankings" with the "Por juego" tab,
   **Then** they can pick a game and see its podium (top 3) and the rest of its table, filtered by
   the selected period.
2. **Given** the "Global" tab, **When** it is selected, **Then** it lists one row per game that
   has saved scores in the selected period, with the game, its record holder's initials, the
   record and its date, ordered from the most recent record to the oldest. There is no podium in
   this view, because records from different games cannot be ranked against each other.
3. **Given** the "Amigos" tab, **When** it is selected, **Then** a Spanish notice says it will be
   available with player accounts (there are no accounts or friends yet).
4. **Given** the "Tu posición" bar, **When** the visitor has saved scores from this browser,
   **Then** it shows their best position in the current "Por juego" view, or in "Global" the
   records they hold; otherwise it is hidden.
5. **Given** a demo-mode game is selected in "Por juego", **When** the view is shown, **Then** it
   shows the same "próximamente" state as its detail page.

---

### Edge Cases

- Two scores tie: the one saved first ranks higher.
- Initials with an unfilled slot ("_"): the player cannot save until all three are letters or
  digits, or the remaining slots are filled with a default; empty initials are never stored.
- Offensive initials: a small blocklist of three-letter words is rejected with a Spanish message.
- A player saves many scores in a row: each one is a separate entry; the leaderboard may show the
  same initials several times.
- Impossible scores (negative, non-integer, above the game's maximum possible score) are rejected
  and never appear on a leaderboard.
- The backend is not configured (no environment variables, e.g. a local build): pages still build
  and render; leaderboards show the "no disponible" state and saving reports an error.
- A game without a real engine (demo mode): its game over screen never asks for initials, and its
  leaderboards show "próximamente" (FR-003).
- The browser blocks local storage: scores can still be saved; only the "tú" highlight and
  "Tu récord" fall back to empty.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Players MUST be able to save a finished game's score with three initials (letters
  A–Z or digits 0–9) from the "¡NUEVO RÉCORD!" screen.
- **FR-002**: A saved score MUST record the game, the initials, the score and the moment it was
  set; it MUST be visible to all visitors from then on.
- **FR-003**: Only games with a real engine (today: Ladrillazo) MUST accept saved scores; demo-mode
  games MUST NOT store their simulated scores. Their leaderboards (detail page and Rankings) MUST
  show an empty "próximamente" state until they get a real engine, and their play screen MUST show
  no global record or personal best; the sample leaderboards are removed.
- **FR-004**: A score MUST qualify for the initials screen when it beats the player's best score
  saved from this browser for that game, or when it would enter that game's all-time top 10.
- **FR-005**: The system MUST reject scores that are not whole numbers, are negative, or exceed the
  game's maximum possible score, and MUST limit how many scores one browser can save per minute.
- **FR-006**: The game detail page MUST show that game's top 10 scores for the selected period
  ("Hoy", "Semana", "Histórico"), with position, initials and score.
- **FR-007**: Periods MUST be calendar-based in the portal's time zone: "Hoy" is the current day,
  "Semana" the last 7 days, "Mes" the last 30 days, "Histórico" all time.
- **FR-008**: The play screen's global record and holder MUST come from the game's all-time top
  score; "Tu récord" MUST come from the best score saved from this browser.
- **FR-009**: Scores saved from this browser MUST be highlighted as the player's own ("tú") in
  leaderboards, including their position when it falls outside the listed top rows.
- **FR-010**: The Rankings page MUST show real scores in the "Por juego" view (game selector,
  podium and table) and in the "Global" view (one row per game with its record holder, most
  recent record first, no podium), with the period filters "Hoy", "Semana", "Mes" and
  "Histórico". "Amigos" shows a notice that it will arrive with player accounts.
- **FR-011**: Every leaderboard MUST have loading, empty and error states in Spanish, styled like
  the rest of the portal, at 390 px and 1440 px.
- **FR-012**: Pages MUST keep working (and building) when the scores service is not configured or
  unreachable; sample data MUST NOT be shown as if it were real scores.
- **FR-013**: Nobody can edit or delete a saved score from the portal; removing abusive entries is
  an administrative task outside the portal.
- **FR-014**: All new visible text MUST be in Spanish (the closed list of arcade terms excepted).

### Key Entities

- **Score entry**: one saved result. Game, three initials, score (whole number), moment it was set,
  and an anonymous browser identifier used only to recognise "tú" and enforce the save limit.
- **Game**: the existing catalog game; gains whether it accepts real scores and its maximum
  possible score.
- **Leaderboard view**: a game's entries for one period, ordered by score (highest first, earliest
  first on ties), limited to the top rows plus the viewer's own best position.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A player can save a qualifying score in under 15 seconds from the moment the
  "¡NUEVO RÉCORD!" screen appears.
- **SC-002**: A saved score appears on the game's detail page leaderboard for any visitor within
  5 seconds of being saved (on their next load or tab change).
- **SC-003**: 100% of scores outside the valid range for their game are rejected in testing.
- **SC-004**: Leaderboard content appears within 2 seconds on a typical connection, and the rest of
  the page never waits for it.
- **SC-005**: With the scores service switched off, every page still loads, and every leaderboard
  shows its Spanish unavailable state; no sample names or scores appear as real data.
- **SC-006**: Detail, play and Rankings screens match the design reference at 390 px and 1440 px in
  all states (loading, empty, error, filled).

## Assumptions

- There are no player accounts yet, so a score's identity is its three arcade initials; the "tú"
  highlight and "Tu récord" rely on an anonymous identifier kept in the browser and are lost if
  the player clears it. Accounts will later be able to claim these scores; that is out of scope.
- Scores are submitted from the player's browser, so a determined cheater could forge one; the
  range checks and rate limit of FR-005 are the accepted protection for this version.
- The existing Supabase connection (feature 001) is the backend; the leaderboard is the first
  data the portal stores there.
- Ladrillazo's maximum possible score is fixed by its three levels and is known in advance.
- The portal's time zone for periods is America/Bogota (UTC−5), matching the tournament's dates.
- Score display keeps today's format (thousands separated with "."); time-based scores (e.g. Turbo
  Taco) are not needed until those games get a real engine.
- The current sample "pixel_pao" player, coins and the "▲ 18 esta semana" delta are removed or
  hidden where they would contradict real data, since there is no history to compute a delta.

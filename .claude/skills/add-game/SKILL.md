---
name: "add-game"
description: "Integrate a real, playable game into La Maquinita with its leaderboard, from a folder in references/ or from an original design, through the Spec Kit workflow (specify → plan → tasks → implement → verify). Use when the user wants to add, port or integrate a game, a 'nuevo juego', 'integrar un juego', 'portar el tetris', or a game 'con su leaderboard'."
argument-hint: "<references/carpeta | descripción del juego> [fase]"
user-invocable: true
disable-model-invocation: false
---

## User Input

```text
$ARGUMENTS
```

Consider the user input before proceeding. It is either a reference folder
(`references/<name>`), a description of an original game, or a phase name to resume
(`intake`, `specify`, `plan`, `tasks`, `implement`, `verify`).

## What this skill does

It repeats, for a new game, the work that features 002 (Ladrillazo engine), 003 (instant game
pages, title fit, controls panel ≤ 3 rows) and 004 (real leaderboards in Supabase) did by hand.
The result of a full run is a Spec Kit feature (`specs/NNN-<slug>-integration/`) whose
implementation makes the game playable in `/juegos/<slug>/jugar` with real engine, saved scores
and leaderboards on the detail page, play screen and Rankings.

Supporting files (read them when the phase says so, not all up front):

- [references/integration-checklist.md](references/integration-checklist.md): every file and
  rule a game integration touches.
- [references/engine-contract-fit.md](references/engine-contract-fit.md): whether the game fits
  the current engine contract and how to generalize it when it doesn't.
- [references/verification.md](references/verification.md): quickstart template and quality
  gates.

Rules that hold in every phase:

- All portal copy the game adds is Spanish, except the closed list "PRESS START", "GAME OVER",
  "INSERT COIN TO CONTINUE" (constitution Principle I). Engines draw no text.
- `references/` is read-only. Assets are copied to `public/games/<slug>/`, code is ported to
  `lib/games/<slug>/`.
- A game designed from scratch must be original: genre mechanics are fine, a recreation of a
  specific existing game (its name, characters, art, music, levels or look) is not. Porting a
  game the user placed in `references/` is fine; keep its asset credits.
- Human review between phases stays: never approve a spec, never commit, never push or run
  `db:push` unless the user asks.

## Phase detection

If the input names a phase, run it. Otherwise:

1. Read `.specify/feature.json`. If its `feature_directory` is a game integration created by
   this skill (its `spec.md` input line mentions `add-game`) and is not finished, resume at the
   first missing artifact: no `plan.md` → **Plan**; no `tasks.md` → **Tasks**; open tasks in
   `tasks.md` → **Implement**; all tasks done → **Verify**.
2. Otherwise start at **Preflight** with a new game.

Tell the user which phase you are running and why, in one line.

## Phase 1 — Preflight

1. `git status`: the tree must be clean (Spec Kit creates the feature branch). If not, stop and
   ask the user to commit or stash.
2. Read `CLAUDE.md`, `.specify/memory/constitution.md`,
   the newest engine contract (the highest-numbered `specs/*/contracts/engine.md`; today
   `specs/006-la-culebrita-integration/contracts/engine.md`, v2.1) and its skins addition
   (`specs/008-game-skins/contracts/skins.md`, v2.2: every engine ships `clasico`, `neon` and
   `retro`),
   `specs/004-game-leaderboard/contracts/leaderboard-seam.md` and
   `specs/004-game-leaderboard/contracts/database-functions.md`.
3. Read the current code of the seams the game plugs into: the shared engine types in
   `lib/games/engine.ts`, the registry in `components/game/engines.ts`, the play screen
   `components/game/GameScreen.tsx` (touch pad, fixed "B · escudo" label, slot aspect classes,
   HUD stats), one existing engine and its canvas as a worked example (e.g.
   `lib/games/la-culebrita/` and `components/game/LaCulebritaCanvas.tsx`), the `Game` type and
   the engine entries in `lib/data.ts`, and the `leaderboard_games` part of the newest
   migration in `supabase/migrations/`. The code wins over the contract doc if they differ.

## Phase 2 — Source

**From `references/<name>/`**: read every source file, HTML, CSS and its `CLAUDE.md`/README in
full (no skimming: fidelity depends on it). Write down:

- Logical resolution / field size and aspect ratio.
- Inputs (keys, mouse, touch) and what each does; held vs. pressed.
- Game states and transitions (start, serve/spawn, level change, pause, win, lose).
- Stats the game tracks (score, lives, level, lines, time…).
- Scoring rules: every way points are earned, and whether the game can end by winning or is
  endless.
- Assets (images, sounds, fonts) with sizes and any credit/licence note.
- Text the game draws on its canvas (it must move to portal overlays).
- Globals and import-time side effects that the port must remove.

**From scratch**: agree a short original design with the user (genre, core loop, controls,
scoring, end condition, art approach: drawn shapes or new assets). Write it down in the same
shape as the list above.

## Phase 3 — Intake

Ask with AskUserQuestion only what the source does not answer (at most 4 questions per call,
recommended option first):

- **Catalog entry**: upgrade an existing demo game in `lib/data.ts` whose name/category fits
  (e.g. a falling-blocks puzzle → "Bloques Bravos", Puzzle) or add a new entry. Spanish name
  and slug. A new entry needs every `Game` field (category, difficulty, players, duration,
  tagline, description…), all in Spanish.
- **Controls**: the detail page controls panel allows at most 3 desktop rows (003 FR-010; more
  rows widen the page past 1440 px). Propose `desktop` rows, `hud` lines, the `touch` sentence,
  the loading `tip`, and the touch pad: the registry `touch` map (each `EngineInput` it uses →
  `"hold"` or `"press"`) and the `aLabel` of A. That map is what draws and wires the pad for an
  engine game; `controls.pad` (`vertical`, `b`) is still required in `lib/data.ts` but only
  drives demo mode, so set it to match the `touch` map.
- **Leaderboard limits**: `max_score` must be finite and defensible, because `submit_score`
  rejects anything above it. For a game that can be finished, derive it exactly (Ladrillazo:
  150 bricks × 10 = 1500). For an endless game, agree a cap with the reasoning written in the
  spec (e.g. the best rate of points per minute × a generous session length) and say that
  cheating below the cap is the accepted risk (004 Assumptions). `score_step` is the GCD of
  every score increment (1 if increments like soft drop add single points).
- **Credit line** shown under the game area (e.g. "Gráficos: Petraheim"), if the assets need
  one.

## Phase 4 — Contract fit

Run the test in [references/engine-contract-fit.md](references/engine-contract-fit.md). Record
either "fits the current contract" or the list of generalizations needed. Show the user a
summary of phases 2–4 (source facts, intake answers, contract outcome) and ask for
confirmation before creating the spec.

## Phase 5 — Specify

Compose the feature description below (Spanish or English, as the user writes) and invoke
`/speckit-specify` with it through the Skill tool:

```text
[add-game] Integrar <Nombre> (<slug>) como juego real con leaderboard.
Origen: <references/<name>/ | diseño original: resumen>.
Catálogo: <actualizar la entrada demo "<X>" | nueva entrada> en lib/data.ts, categoría <C>.
Motor: puerto a lib/games/<slug>/ con el contrato de motor vigente (<versión>); <encaja tal cual |
generalizar el contrato: lista>. Campo lógico <W×H> (<aspecto>).
Controles (≤ 3 filas): <filas>; táctil: <frase>; cruceta: <vertical sí/no, B sí/no>.
Puntuación: <reglas>; max_score <N> (<razonamiento>), score_step <S>.
Recursos: <lista> → public/games/<slug>/; crédito "<texto>".
Fuera de alcance: otros juegos, cuentas de jugador, cambios en lib/leaderboard.ts o en las
funciones SQL.
```

After the spec is written, stop. Ask the user to review it and offer `/speckit-clarify`.

## Phase 6 — Plan and tasks

1. Read [references/integration-checklist.md](references/integration-checklist.md) and, if the
   contract must change, [references/engine-contract-fit.md](references/engine-contract-fit.md).
2. Invoke `/speckit-plan` with arguments telling it to cover every item of the integration
   checklist (paste the checklist's section titles and file paths), to put the contract
   generalization (if any) first, and to record the leaderboard limits in `data-model.md`.
3. Stop for review. Then invoke `/speckit-tasks` with the same guidance, so each checklist
   item becomes at least one task, and suggest `/speckit-analyze`.

## Phase 7 — Implement

Invoke `/speckit-implement`. Remind the user of the order the database work must follow:
migration file → `npm run db:reset` → `npm run db:types` (local stack, Docker) → PR review →
`npm run db:push -- --dry-run` → `npm run db:push`. Never apply schema changes to the remote
project directly.

## Phase 8 — Verify

1. Make sure the feature has a `quickstart.md` built from
   [references/verification.md](references/verification.md) with the game's real values.
2. Run the quality gates: `npm run lint && npx tsc --noEmit && npm run format:check && npm run
build`. Report failures with their output.
3. List the manual scenarios still pending, and the `db:push` step if it has not been done.

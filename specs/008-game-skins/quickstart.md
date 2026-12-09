# Quickstart: validate Game Skins

Prerequisites: `npm install`; `.env.local` optional (scores need it, skins do not).

```bash
npm run dev                       # http://localhost:3000
```

Before implementing, capture Clásico references: for each real game open
`/juegos/<slug>/jugar`, wait for PRESS START, screenshot the cabinet, then start and screenshot
after ~3 s (Playwright MCP or the browser). Keep them in the scratchpad.

## S1 · Picker on the start screen (US1)

Open `/juegos/la-culebrita/jugar`. Expect: under PRESS START a group "Aspecto" with "Clásico"
(active), "Neón", "Retro". Click "Retro": the canvas behind turns green phosphor at once, the
screen stays on PRESS START. Click PRESS START elsewhere: the game starts in Retro.

## S2 · Not during a game (US1.3) and back on the end screen (US1.4, R2)

While playing or paused, no picker is shown. Lose the game (no record): the end screen shows the
picker; pick "Neón", press "↻ Reintentar": the new game is Neón.

## S3 · Keyboard (US1.5, R3)

Tab to the picker, use ←/→ and Space: the skin changes and the game does **not** start. Tab away,
press Enter: the game starts.

## S4 · Memory per game (US2)

Pick Neón in Cometa Loca and Retro in Bloques Bravos; reload both: each keeps its skin. Open
Ladrillazo: Clásico. In DevTools set `localStorage["lm-skins"]` to `"oops"`, then to
`{"la-culebrita":"x"}`, reload: Clásico, no errors. Private window: picking works, not remembered.

## S5 · Clásico unchanged (US3, SC-002)

Repeat the reference screenshots in Clásico: no visible difference, including Ladrillazo's black
background. With reduced motion emulated, behaviour matches today.

## S6 · Neón and Retro per game (US4, US5)

For each game, play in Neón and in Retro and check against [palettes.md](./palettes.md):
glow on the listed roles in Neón; in Retro only the game's colours and no glow. Specifically:
Bloques Bravos locked pieces show their marks and the ghost is an outline; La Culebrita's golden
fruit has its frame and the head turns off on loss; Cometa Loca's rock, scrap and shots are told
apart; Ladrillazo keeps its pixel art in greys. Overlays (pause, end) stay readable on Bloques
Bravos' light Retro board.

## S7 · No colour outside the palette (FR-003)

```bash
grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(" lib/games/*/ --include=*.ts | grep -v "/skins.ts"
```

Expect no output (comments aside).

## S8 · Scores and demos (US6)

In Retro, finish a qualifying game and save: record flow and leaderboard as before. Open a demo
game (e.g. `/juegos/salto-pixel/jugar`): no picker.

## S9 · Performance and loading (SC-006, SC-007)

Mobile emulation (390×844, 4× CPU throttle): 2 minutes in Neón per game without visible stutter.
Ladrillazo loads in Retro about as fast as in Clásico; with the sheet request blocked, the error
and retry flow works and the retry keeps the skin.

## S10 · Gates

```bash
npm run lint && npx tsc --noEmit && npm run format:check && npm run build
npm run build && npx next start   # instant navigation to the play pages still works
```

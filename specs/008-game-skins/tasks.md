---
description: "Task list for Game Skins"
---

# Tasks: Game Skins (clásico, neon y retro for every real game)

**Input**: Design documents from `specs/008-game-skins/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/skins.md](./contracts/skins.md),
[palettes.md](./palettes.md), [quickstart.md](./quickstart.md)

**Tests**: Not requested (the project has no test suite). Each phase ends with the matching
manual scenario from [quickstart.md](./quickstart.md); the quality gates run in the last phase.

**Organization**: The Clásico refactor (US3) is the base every other story builds on, so it runs
first even though US1 has the same priority. The picker (US1) and memory (US2) come next with
Neón/Retro temporarily equal to Clásico; US4 and US5 then fill in the real palettes. Engines are
done one at a time in the order La Culebrita → Cometa Loca → Bloques Bravos → Ladrillazo.

**Rules for every engine task**: all colour values come from [palettes.md](./palettes.md); after
the refactor no hex or `rgb(a)` literal remains outside `lib/games/<slug>/skins.ts` (quickstart
S7); `skins.ts` is pure data (no DOM, no side effects); Spanish comments like the existing code.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: User story from spec.md (US1–US6)

---

## Phase 1: Setup

- [x] T001 Confirm the branch is `feat/skin-designer` and the tree is clean apart from `CLAUDE.md`, `.claude/agents/skin-designer.md` and `specs/008-game-skins/`; confirm no `public/games/*` asset will be added (research R9)
- [x] T002 (screenshots saved under `.playwright-mcp/skins/`, git-ignored, because the browser tool only writes inside the repo) Capture the Clásico reference screenshots before touching any engine (quickstart intro, spec SC-002): with `npm run dev`, for each of `ladrillazo`, `bloques-bravos`, `la-culebrita`, `cometa-loca` open `/juegos/<slug>/jugar`, screenshot the cabinet on PRESS START and ~3 s after starting, once normally and once with `prefers-reduced-motion: reduce` emulated; save them under the session scratchpad (not in the repo)

---

## Phase 2: Foundational — contract types and skin constants (blocks every story)

- [x] T003 In `lib/games/engine.ts` (types only, no runtime values): add `export type SkinKey = "clasico" | "neon" | "retro";`, `export type EngineOptions = { /** Aspecto inicial; por defecto "clasico". */ skin?: SkinKey };` and to `EngineHandle` the member `/** Cambia la paleta activa; se ve desde el siguiente fotograma. No cambia el estado de la partida. */ setSkin(skin: SkinKey): void;`; update the header comment to "Contrato: specs/008-game-skins/contracts/skins.md (v2.2 = v2.1 de 006 + aspectos)"
- [x] T004 [P] Create `lib/skin.ts` with the constants only (the hook comes in T016): `SKINS = ["clasico", "neon", "retro"] as const satisfies readonly SkinKey[]`, `DEFAULT_SKIN: SkinKey = "clasico"`, `SKIN_LABELS: Record<SkinKey, string> = { clasico: "Clásico", neon: "Neón", retro: "Retro" }`, `isSkinKey(v: unknown): v is SkinKey`; import `SkinKey` from `@/lib/games/engine`
- [x] T005 In `components/game/engines.ts`: add `skin: SkinKey` to `EngineCanvasProps`; update the header comment to point to `specs/008-game-skins/contracts/skins.md` (v2.2)

**Checkpoint**: `npx tsc --noEmit` fails only where engines and wrappers do not yet implement `setSkin`/`skin` (expected until Phase 3).

---

## Phase 3: User Story 3 — Clásico is exactly today's look (Priority: P1) 🎯 base

**Goal**: Every engine draws from a palette, accepts the skin at creation and through `setSkin`, and Clásico is pixel-identical (spec US3, FR-002, FR-003, FR-016; research R1, R6, R9).

**Independent Test**: quickstart S5 and S7 against the T002 screenshots.

Per-engine pattern (T006–T009): create `skins.ts` exporting the engine's `Palette` type (roles from data-model.md) and `SKINS: Record<SkinKey, Palette>` with `clasico` = today's values and, for now, `neon` and `retro` = `clasico` (`const clasico: Palette = {…}; export const SKINS = { clasico, neon: clasico, retro: clasico }`, with a `// TODO(US4/US5)` comment); change the factory to `(canvas, events, options: EngineOptions = {})`, hold `let pal = SKINS[options.skin ?? "clasico"]` in the closure and read every colour, alpha and blur from `pal`; add `setSkin(skin) { pal = SKINS[skin]; }` to the returned handle; then update the matching `components/game/<Name>Canvas.tsx`: accept `skin`, keep a `skinRef` updated in the existing ref effect, pass `{ skin: skinRef.current }` at creation, and add `useEffect(() => { handleRef.current?.setSkin(skin); }, [skin])` with a local `handleRef` set where `onHandle` is called.

- [x] T006 [US3] La Culebrita: create `lib/games/la-culebrita/skins.ts` (roles: `bg`, `grid`, `body`, `head`, `fruit`, `leaf`, `fruitShade`, `golden`, `goldenFrame: string | null` = `null`, `white`, `pupil`, `highlight: string | null`, `haloAlpha` = 0.35, `winFlash`, `loseHead`, `glow: { head: 12, body: 0, fruit: 12, golden: 18, winFlash: 0, loseHead: 0 }`); remove `INK`…`WHITE` and the two `rgba` constants from `lib/games/la-culebrita/rules.ts:76-84`; refactor `lib/games/la-culebrita/engine.ts` (uses at 278, 298-301, 313, 316, 327-336, 345-356, 371, 377, 390-392, 403, 407, 416-419) to `pal`; add `setSkin`; update `components/game/LaCulebritaCanvas.tsx`
- [x] T007 [US3] Cometa Loca: create `lib/games/cometa-loca/skins.ts` (roles: `bg`, `stars: [{color, alpha}×3]` = white at 0.25/0.45/0.8, `ship`, `flame`, `asteroids: [string, string]` = cyan, violet, `asteroidFillAlpha` 0.18, `crackAlpha` 0.8, `scrap`, `scrapHole`, `shot`, `shield`, `shieldFillAlpha` 0.12, `multOn`, `gaugeOn`, `off`, `burst`, `burstStill`, `winFlash: [string, string]`, `glow` per role with today's values: ship 16, flame 0, asteroid 12, scrap 10, shot 8, shield 18, multOn 8, gaugeFull 10, burst 14); remove the colour constants from `lib/games/cometa-loca/rules.ts:122-131` and the alphas from `STAR_LAYERS` (`engine.ts:98-102`, keep speeds); store the asteroid colour as index 0/1 at spawn instead of a hex (`engine.ts:256`); refactor every draw use (467-476, 496-509, 522-530, 547-560, 576-594, 606-618, 626-637) to `pal`; add `setSkin`; update `components/game/CometaLocaCanvas.tsx`
- [x] T008 [US3] Bloques Bravos: create `lib/games/bloques-bravos/skins.ts` (roles: `boardBg`, `sideBg`, `grid`, `pieces` indexed 1–8 as `COLORS` today, `marks` 1–8 all `"none"` except the nut keeping today's recess, `markColor`, `highlight: string | null` = `"rgba(255,255,255,0.12)"`, `nutRecess` = `"rgba(0,0,0,0.25)"`, `ghost: { kind: "alpha"; alpha: 0.2 }`, `glowActive: 0`, `glowLocked: 0`); remove `COLORS` from `lib/games/bloques-bravos/pieces.ts:22-32` (shapes stay) and `BOARD_BG`/`SIDE_BG`/`GRID` from `engine.ts:34-36`; refactor `drawBlock` (`engine.ts:288-299`), grid/frames (309, 327, 350) and the ghost (365) to `pal`; add `setSkin`; update `components/game/BloquesBravosCanvas.tsx`
- [x] T009 [US3] Ladrillazo: create `lib/games/ladrillazo/skins.ts` (roles: `bg` = `"#000000"`, `sheet: { kind: "original" } | { kind: "boost"; sat: number; light: number } | { kind: "quantize"; shades: [string, string, string, string] }` = original, `rowGlow: Record<SpriteBlockColor, { blur: number; color: string }>` all blur 0, `paddleGlow`, `ballGlow` blur 0); extend the factory options to `EngineOptions & { assetBase?: string }`; replace `clearRect` at `lib/games/ladrillazo/engine.ts:324` with `fillRect` in `pal.bg`; keep the loaded sheet as `originalSheet` and draw from `sheetFor(skin)` (for now always the original); add `setSkin`; keep the skin across `retryAssets()`; update `components/game/LadrillazoCanvas.tsx` (its `bg-black` class can stay: it only shows in the `object-contain` bars)
- [x] T010 [US3] Compare all four games in Clásico against the T002 screenshots (normal and reduced motion) and run quickstart S7; fix any difference before continuing

**Checkpoint**: `npx tsc --noEmit` passes; Clásico identical; no colour literal outside `skins.ts`.

---

## Phase 4: User Story 1 — Pick a skin before playing (Priority: P1)

**Goal**: "Aspecto" radio group on the start and end overlays of engine games; choosing redraws at once and never starts a game (spec US1, FR-010, FR-011, FR-014, FR-015; research R2–R4).

**Independent Test**: quickstart S1–S3 (Neón/Retro still look like Clásico until US4/US5; check `setSkin` is called, e.g. with a temporary different `bg` or by logging).

- [x] T011 [P] [US1] Create `components/game/SkinPicker.tsx` (`"use client"`): props `{ value: SkinKey; onChange(skin: SkinKey): void; className?: string }`; root `<div role="radiogroup" aria-label="Aspecto" data-skin-picker className="flex gap-1 rounded bg-deep/80 p-1 font-mono text-xs lg:text-sm …">`; one `<button type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1}>` per `SKINS` entry with `SKIN_LABELS` text and the `SegmentedTabs` item classes (`rounded-[3px] px-2 py-1.5 transition-colors`, active `bg-line text-cyan`, else `text-muted hover:text-text`); ←/→ (and ↑/↓) move the selection with wrap-around and focus the new radio; click selects; no new colours or glow values (constitution II)
- [x] T012 [US1] In `components/game/GameScreen.tsx`, add skin state for now as `const [skin, setSkin] = useState<SkinKey>(DEFAULT_SKIN)` (replaced by `useSkin(slug)` in T016) and pass `skin={skin}` to `<Canvas>` (line ~504)
- [x] T013 [US1] In `components/game/GameScreen.tsx` overlay `case "start"` (~line 751): turn the outer `<button>` into `<div className={`${base} gap-7 bg-deep/60`}>` containing (a) a full-area `<button type="button" onClick={p.onStart} aria-label="PRESS START" className="absolute inset-0" />` first, (b) the existing name, PRESS START `Blink` and record line wrapped with `pointer-events-none relative`, and (c) when `p.skinPicker` is given, the picker in a `relative` wrapper (pointer events on); visuals otherwise unchanged (research R3)
- [x] T014 [US1] In `components/game/GameScreen.tsx` overlay `case "over"`: render `p.skinPicker` below the "↻ Reintentar"/"Salir" row and above `INSERT COIN TO CONTINUE`; add the optional prop `skinPicker?: ReactNode` to the overlay props and pass `<SkinPicker value={skin} onChange={setSkin} />` only when `def` exists (demo games get none, FR-015)
- [x] T015 [US1] In the global `keydown` handler of `components/game/GameScreen.tsx` (~line 290), return early when `(e.target as Element | null)?.closest?.("[data-skin-picker]")` so Enter/Space on the picker never starts (`start`) or restarts (`over`) a game (research R3)

**Checkpoint**: quickstart S1–S3 pass (with placeholder palettes); demo play screen shows no picker.

---

## Phase 5: User Story 2 — The choice is remembered per game (Priority: P1)

**Goal**: Per-game memory in `localStorage["lm-skins"]` with safe fallbacks (spec US2, FR-012, FR-013; research R5).

**Independent Test**: quickstart S4.

- [x] T016 [US2] In `lib/skin.ts` add `"use client"` and `useSkin(slug: string): [SkinKey, (skin: SkinKey) => void]` following `lib/useFavorites.ts`: key `"lm-skins"`; module cache `Record<string, SkinKey> | null`; `read()` parses JSON in `try`, keeps only entries whose value passes `isSkinKey` and returns `{}` for absent/unparseable/non-object values ("absent, unparseable, not a plain object → `{}`; entry not a `SkinKey` → ignored; slug with no entry → `clasico`", data-model.md); `write()` merges `{ [slug]: skin }`, updates the cache, `setItem` inside `try {} catch {}` and notifies listeners; `useSyncExternalStore(subscribe, () => read()[slug] ?? DEFAULT_SKIN, () => DEFAULT_SKIN)` (server snapshot `clasico`, FR-013). Return a stable snapshot value (a string), so no extra renders
- [x] T017 [US2] In `components/game/GameScreen.tsx`, replace the T012 `useState` with `const [skin, setSkin] = useSkin(slug);`

**Checkpoint**: quickstart S4 passes (reload keeps per-game skin; invalid storage and private mode fall back to Clásico without errors).

---

## Phase 6: User Story 4 — Neón looks brighter (Priority: P2)

**Goal**: Real Neón palettes and glow (spec US4, FR-004; research R8, R9).

**Independent Test**: quickstart S6 (Neón part) and S9.

- [x] T018 [P] [US4] `lib/games/la-culebrita/skins.ts`: replace the `neon` placeholder with the Neón column of palettes.md (body glow 6, head 18, fruit 18, golden 24, win flash 18, lose head 18, halo alpha 0.45, highlight `rgba(255,255,255,0.2)`); in `lib/games/la-culebrita/engine.ts` draw the body as one path filled once when `pal.glow.body > 0` (research R8)
- [x] T019 [P] [US4] `lib/games/cometa-loca/skins.ts`: Neón column of palettes.md (stars 0.35/0.6/1, ship 22, flame 10, asteroids 16, scrap 14, shots 12, shield 24 with fill 0.18, multiplier 10, gauge 14, burst 20, fill/crack alpha 0.25/0.9); in `lib/games/cometa-loca/engine.ts` apply `pal.glow.flame` to the flame draw (today it has none)
- [x] T020 [P] [US4] `lib/games/bloques-bravos/skins.ts`: Neón column of palettes.md (`glowActive` 10 in the piece colour, `glowLocked` 0, highlight 0.2, recess 0.35); in `lib/games/bloques-bravos/engine.ts` apply `glowActive` to the falling piece and the next-piece preview only, `glowLocked` to locked blocks
- [x] T021 [US4] Ladrillazo Neón: in `lib/games/ladrillazo/sprites.ts` add `deriveSheet(original: HTMLCanvasElement, treatment: Palette["sheet"]): HTMLCanvasElement` that copies to a new canvas and, for `boost`, multiplies saturation by `sat` (1.25) and lightness by `light` (1.1) per opaque pixel via `getImageData`/`putImageData`; in `lib/games/ladrillazo/engine.ts` make `sheetFor(skin)` cache results in a `Map<SkinKey, HTMLCanvasElement>` and fall back to the original sheet if `deriveSheet` throws (spec edge case); apply `rowGlow[color]` around brick and explosion draws and `paddleGlow`/`ballGlow` (`engine.ts:330-352`), resetting `shadowBlur` after each; fill the `neon` palette in `lib/games/ladrillazo/skins.ts` from palettes.md (bg `#05050D`, row glows 6 in their tints, paddle 14 `#2EF6FF`, ball 12 `#FFFFFF`)

**Checkpoint**: quickstart S6 (Neón) and S9 pass on all four games.

---

## Phase 7: User Story 5 — Retro has its own flavour per game (Priority: P2)

**Goal**: Real Retro palettes, ≤ 5 colours, no glow, and the distinguishability hints (spec US5, FR-005, FR-006; research R7, R9).

**Independent Test**: quickstart S6 (Retro part).

- [x] T022 [P] [US5] La Culebrita Retro (green phosphor `#031A09`, `#0B3D18`, `#1E9E3E`, `#66FF7A`, `#D4FFD9`): fill `retro` in `lib/games/la-culebrita/skins.ts` from palettes.md (all glows 0, `haloAlpha` 0, `highlight` null, `goldenFrame` `#D4FFD9`, `loseHead` `#031A09`); in `lib/games/la-culebrita/engine.ts` skip the halo when `haloAlpha` is 0, skip the highlight when null, and draw a 1-px frame around the golden fruit's cell when `goldenFrame` is set
- [x] T023 [P] [US5] Cometa Loca Retro (amber phosphor `#120A00`, `#4A2E00`, `#A86B00`, `#FFB000`, `#FFE0A0`): fill `retro` in `lib/games/cometa-loca/skins.ts` from palettes.md (both asteroids `#A86B00`, fill alpha 0, crack alpha 1, shield fill 0, all glows 0, `burstStill` `#A86B00`); in `lib/games/cometa-loca/engine.ts` skip fills whose alpha is 0
- [x] T024 [P] [US5] Bloques Bravos Retro (4-shade green handheld `#0F380F`, `#306230`, `#8BAC0F`, `#9BBC0F`): fill `retro` in `lib/games/bloques-bravos/skins.ts` from palettes.md (marks I/O `none`, T/S `square`, Z/J `dot`, L `band`, nut `hole`; `markColor` `#9BBC0F`; highlight null; recess `#9BBC0F`; ghost `{ kind: "outline", color: "#306230" }`; glows 0); in `lib/games/bloques-bravos/engine.ts` draw the marks in `drawBlock` (inner square = centred square at 40 % of the cell, dot = centred square at 20 %, band = horizontal bar at 25 % height through the centre) and the outline ghost (1-px `strokeRect` per cell)
- [x] T025 [US5] Ladrillazo Retro ("Pocket" greys `#101418`, `#4A5560`, `#8C99A6`, `#E0E6EB`): in `deriveSheet` (`lib/games/ladrillazo/sprites.ts`) implement `quantize`: for each pixel with alpha > 0 compute luminance (0.2126 R + 0.7152 G + 0.0722 B) and map to `shades[0..3]` with thresholds at 64, 128, 192, keeping alpha; fill `retro` in `lib/games/ladrillazo/skins.ts` (bg `#101418`, `sheet: { kind: "quantize", shades: [...] }`, all glows 0); check the paddle's stripes and the explosions stay visible
- [x] T026 [US5] Check every Retro skin uses at most 5 distinct colours and no glow (read each `retro` object), and that pause/end overlays stay readable over Bloques Bravos' light board (palettes.md check: `bg-deep/60` text ≈ 7.9:1)

**Checkpoint**: quickstart S6 (Retro) passes; a tester names every piece/fruit/object from a still screenshot (SC-005).

---

## Phase 8: User Story 6 — Scores and the rest of the portal are unaffected (Priority: P1)

**Goal**: Skins stay cosmetic (spec US6, FR-009, FR-018).

**Independent Test**: quickstart S8.

- [x] T027 [US6] (no real score was saved: the configured Supabase is the production project; checked instead that `lib/leaderboard.ts` and `supabase/` have no skin reference and the record flow code is untouched) Run quickstart S8: save a qualifying score in Retro and in Neón (Supabase configured) and confirm the record flow and leaderboards are unchanged; confirm a demo game (`/juegos/salto-pixel/jugar`) shows no picker; `grep -rn "skin" lib/leaderboard.ts supabase/` returns nothing

---

## Phase 9: Polish & cross-cutting

- [x] T028 [P] Update `CLAUDE.md`: in Architecture, the engine contract reference becomes `specs/008-game-skins/contracts/skins.md` (v2.2 = 006 v2.1 + `options.skin` and `setSkin`); add that each engine has `lib/games/<slug>/skins.ts` with `clasico`/`neon`/`retro` (`Record<SkinKey, Palette>`, no colour outside it), the play screen's "Aspecto" picker on the start and end overlays, and `lib/skin.ts` (`lm-skins`, per game) next to `lib/player.ts`/`lib/useFavorites.ts`; keep the existing `skin-designer` sentence
- [x] T029 [P] Update `.claude/skills/add-game/references/integration-checklist.md` with a "Skins" item (create `lib/games/<slug>/skins.ts` with the three palettes and an own retro flavour; run the `skin-designer` agent) and `.claude/skills/add-game/references/engine-contract-fit.md` with a row for contract v2.2 (`options.skin`, `setSkin`); mention v2.2 in `.claude/skills/add-game/SKILL.md` where the contract version is named
- [x] T030 [P] In `.claude/agents/skin-designer.md`, note that the skins contract now exists at `specs/008-game-skins/contracts/skins.md` and the provisional contract section only applies if it is missing
- [x] T031 (gates pass except `format:check`, which flags the pre-existing, untouched `specs/005-bloques-bravos-integration/tasks.md`; Ladrillazo Retro thresholds retuned to 40/100/170 after measuring the sheet; on mobile the end overlay uses `gap-2` when the picker shows, so everything fits the 4:3 slot) Run quickstart S9 (performance on throttled mobile, Ladrillazo loading and asset-error retry keeping the skin) and S10 gates: `npm run lint && npx tsc --noEmit && npm run format:check && npm run build`, then `npx next start` and check instant navigation to the play pages
- [x] T032 (first audit: 9 ✅ and 3 ⚠️ — La Culebrita Neón body glow in the win flash, Ladrillazo Neón per-row tint, Ladrillazo Retro outlines merging with the background; all three fixed: `glow.winFlash`, `tints` + `tintRect`, retro shades without the background tone; palettes.md updated) Run the `skin-designer` agent once: the matrix must show ✅ for all 12 game × skin cells; fix any ⚠️ it reports

---

## Dependencies & execution order

- Phase 1 → Phase 2 → Phase 3 (US3) → Phase 4 (US1) → Phase 5 (US2) → Phases 6 (US4) and 7 (US5) → Phase 8 (US6) → Phase 9.
- Inside Phase 3, T006–T009 touch different files and could run in parallel, but doing them in order lets the first one set the pattern; T010 needs all four.
- US4 and US5 depend on US3 only (palettes and `setSkin`); they can be checked with the picker from US1 or by temporarily changing the default skin.
- T021 must precede T025 (`deriveSheet` and the cache).

## Parallel opportunities

- T004 with T003/T005.
- T011 (`SkinPicker`) with Phase 3 work.
- US4: T018, T019, T020 (different engines); then T021.
- US5: T022, T023, T024; then T025.
- Polish: T028, T029, T030.

## Implementation strategy

1. MVP = Phases 1–5: the picker and memory work on all four games, with Clásico guaranteed identical (Neón/Retro still equal Clásico).
2. Add Neón (Phase 6), then Retro (Phase 7), one engine at a time, checking each in the browser.
3. Finish with the US6 checks, docs, gates and a `skin-designer` audit that must come back all ✅.

# Contract: `lib/leaderboard.ts` (data seam)

The only module UI code uses for scores (constitution Principle V). Client-only (`getBrowserSupabase`);
call from effects and handlers. Components never call `supabase.rpc` directly.

```ts
export type Period = "today" | "week" | "month" | "all";

export type ScoreRow = {
  rank: number;
  initials: string;
  score: number;
  createdAt: string; // ISO
  isMine: boolean;
};

export type LeaderboardResult =
  | {
      status: "ok";
      rows: ScoreRow[];
      myBest: ScoreRow | null;
      hasMore: boolean;
    }
  | { status: "unavailable" } // no config or network/service error
  | { status: "not-accepted" }; // demo-mode game → "próximamente"

export type GameSummary =
  | {
      status: "ok";
      record: { initials: string; score: number } | null;
      myBest: number | null;
      top10Threshold: number | null;
    }
  | { status: "unavailable" | "not-accepted" };

export type GlobalRecord = ScoreRow & { gameSlug: string };

export type SubmitError =
  | "unavailable"
  | "game_not_accepted"
  | "invalid_initials"
  | "blocked_initials"
  | "invalid_score"
  | "rate_limited";

export function fetchLeaderboard(
  game: string,
  period: Period,
  opts?: { limit?: number; offset?: number },
): Promise<LeaderboardResult>;
export function fetchGameSummary(game: string): Promise<GameSummary>;
export function fetchGlobalRecords(
  period: Period,
): Promise<{ status: "ok"; rows: GlobalRecord[] } | { status: "unavailable" }>;
export function submitScore(input: {
  game: string;
  initials: string;
  score: number;
}): Promise<
  | { ok: true; rank: number; isRecord: boolean }
  | { ok: false; error: SubmitError }
>;

/** Qualifies for the initials screen (FR-004). */
export function qualifies(score: number, summary: GameSummary): boolean;

/** Spanish message for each SubmitError. */
export const submitErrorText: Record<SubmitError, string>;

/** Labels used by the tabs. */
export const periodLabels: Record<
  Period,
  "Hoy" | "Semana" | "Mes" | "Histórico"
>;
```

Rules:

- `not-accepted` is decided locally from `acceptsScores(getGame(slug))` without a network call.
- The player id (`lm-player`) is read inside the seam; callers never pass it.
- Every function resolves (never rejects); errors become `unavailable` or a `SubmitError`.
- Every call is aborted after 8 s (`AbortSignal.timeout`) and then resolves as `unavailable`, so a
  hung connection never leaves a loading or "Guardando…" state forever.
- `qualifies`: score > 0 and (`myBest` null or score > `myBest`, or `top10Threshold` null or
  score > `top10Threshold`). With `unavailable` summary: qualifies when score > 0 (the save step will
  then show the error and allow retry).

## UI states per component

| Component                   | States                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------- |
| `GameLeaderboard` (detail)  | loading skeleton · rows · empty ("Aún no hay récords. ¡Pon el primero!") · próximamente · no disponible |
| `GameScreen` record area    | loading ("—") · record · sin récord · próximamente (demo)                                               |
| `GameScreen` "record" state | idle · saving · saved · error (message + "Reintentar" / "Salir sin guardar")                            |
| `RankingsView`              | Global · Por juego (selector) · Amigos notice; each with loading/empty/error                            |

// Única puerta de la UI a las puntuaciones (constitución, principio V).
// Contrato: specs/004-game-leaderboard/contracts/leaderboard-seam.md.
//
// Solo navegador: llamar desde efectos o manejadores. Ninguna función rechaza su promesa;
// los fallos se convierten en `unavailable` o en un `SubmitError`.

import { acceptsScores, getGame } from "./data";
import { getPlayerId } from "./player";
import { getBrowserSupabase } from "./supabase/client";

export type Period = "today" | "week" | "month" | "all";

export const periodLabels: Record<
  Period,
  "Hoy" | "Semana" | "Mes" | "Histórico"
> = { today: "Hoy", week: "Semana", month: "Mes", all: "Histórico" };

export type ScoreRow = {
  rank: number;
  initials: string;
  score: number;
  /** ISO */
  createdAt: string;
  isMine: boolean;
};

export type LeaderboardResult =
  | {
      status: "ok";
      rows: ScoreRow[];
      myBest: ScoreRow | null;
      hasMore: boolean;
    }
  | { status: "unavailable" }
  | { status: "not-accepted" };

export type GameSummary =
  | {
      status: "ok";
      record: { initials: string; score: number } | null;
      myBest: number | null;
      top10Threshold: number | null;
    }
  | { status: "unavailable" | "not-accepted" };

export type GlobalRecord = ScoreRow & { gameSlug: string };

export type GlobalRecordsResult =
  { status: "ok"; rows: GlobalRecord[] } | { status: "unavailable" };

export type SubmitError =
  | "unavailable"
  | "game_not_accepted"
  | "invalid_initials"
  | "blocked_initials"
  | "invalid_score"
  | "rate_limited";

export type SubmitResult =
  | { ok: true; rank: number; isRecord: boolean }
  | { ok: false; error: SubmitError };

export const submitErrorText: Record<SubmitError, string> = {
  unavailable: "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.",
  game_not_accepted: "Este juego aún no guarda récords.",
  invalid_initials: "Usa tres letras o números.",
  blocked_initials: "Esas iniciales no están permitidas. Prueba otras.",
  invalid_score: "Esta puntuación no es válida.",
  rate_limited: "Demasiados intentos. Espera un momento y vuelve a intentarlo.",
};

// ---------- Formato ----------

/** 1380 → "1.380" */
export const fmtScore = (n: number) =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Puntuación corta para el podio en móvil: "1,28M", "457K"; por debajo de 100.000, completa. */
export function compactScore(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2).replace(".", ",")}M`;
  if (n >= 100_000) return `${Math.round(n / 1_000)}K`;
  return fmtScore(n);
}

const dateFmt = new Intl.DateTimeFormat("es", {
  day: "2-digit",
  month: "short",
  timeZone: "America/Bogota",
});

/** ISO → "08 nov" (zona horaria del portal). */
export const fmtDate = (iso: string) =>
  dateFmt.format(new Date(iso)).replace(".", "");

// ---------- Lecturas ----------

/** Una petición colgada no debe dejar la UI cargando para siempre. */
const TIMEOUT_MS = 8000;
const timeout = () => AbortSignal.timeout(TIMEOUT_MS);

type RawRow = {
  rank?: number;
  initials: string;
  score: number;
  created_at: string;
  is_mine?: boolean;
  game_slug?: string;
};

const toRow = (r: RawRow, rank = r.rank ?? 0): ScoreRow => ({
  rank,
  initials: r.initials,
  score: r.score,
  createdAt: r.created_at,
  isMine: r.is_mine ?? false,
});

const isAccepted = (slug: string) => {
  const game = getGame(slug);
  return game !== undefined && acceptsScores(game);
};

export async function fetchLeaderboard(
  game: string,
  period: Period,
  opts: { limit?: number; offset?: number } = {},
): Promise<LeaderboardResult> {
  if (!isAccepted(game)) return { status: "not-accepted" };
  const supabase = getBrowserSupabase();
  if (!supabase) return { status: "unavailable" };
  try {
    const { data, error } = await supabase
      .rpc("get_leaderboard", {
        p_game: game,
        p_period: period,
        p_player: getPlayerId(),
        p_limit: opts.limit,
        p_offset: opts.offset,
      })
      .abortSignal(timeout());
    if (error || !data) return { status: "unavailable" };
    const raw = data as {
      rows: RawRow[];
      my_best: RawRow | null;
      has_more: boolean;
    };
    return {
      status: "ok",
      rows: raw.rows.map((r) => toRow(r)),
      myBest: raw.my_best ? { ...toRow(raw.my_best), isMine: true } : null,
      hasMore: raw.has_more,
    };
  } catch {
    return { status: "unavailable" };
  }
}

export async function fetchGameSummary(game: string): Promise<GameSummary> {
  if (!isAccepted(game)) return { status: "not-accepted" };
  const supabase = getBrowserSupabase();
  if (!supabase) return { status: "unavailable" };
  try {
    const { data, error } = await supabase
      .rpc("get_game_summary", {
        p_game: game,
        p_player: getPlayerId(),
      })
      .abortSignal(timeout());
    if (error || !data) return { status: "unavailable" };
    const raw = data as {
      record: { initials: string; score: number } | null;
      my_best: number | null;
      top10_threshold: number | null;
    };
    return {
      status: "ok",
      record: raw.record,
      myBest: raw.my_best,
      top10Threshold: raw.top10_threshold,
    };
  } catch {
    return { status: "unavailable" };
  }
}

export async function fetchGlobalRecords(
  period: Period,
): Promise<GlobalRecordsResult> {
  const supabase = getBrowserSupabase();
  if (!supabase) return { status: "unavailable" };
  try {
    const { data, error } = await supabase
      .rpc("get_global_records", {
        p_period: period,
        p_player: getPlayerId(),
      })
      .abortSignal(timeout());
    if (error || !data) return { status: "unavailable" };
    const raw = data as { rows: RawRow[] };
    return {
      status: "ok",
      rows: raw.rows.map((r, i) => ({
        ...toRow(r, i + 1),
        gameSlug: r.game_slug ?? "",
      })),
    };
  } catch {
    return { status: "unavailable" };
  }
}

// ---------- Escritura ----------

const SUBMIT_ERRORS = new Set<string>([
  "game_not_accepted",
  "invalid_initials",
  "blocked_initials",
  "invalid_score",
  "rate_limited",
]);

export async function submitScore(input: {
  game: string;
  initials: string;
  score: number;
}): Promise<SubmitResult> {
  if (!isAccepted(input.game)) return { ok: false, error: "game_not_accepted" };
  const supabase = getBrowserSupabase();
  if (!supabase) return { ok: false, error: "unavailable" };
  try {
    const { data, error } = await supabase
      .rpc("submit_score", {
        p_game: input.game,
        p_initials: input.initials,
        p_score: input.score,
        p_player: getPlayerId(),
      })
      .abortSignal(timeout());
    if (error) {
      return {
        ok: false,
        error: SUBMIT_ERRORS.has(error.message)
          ? (error.message as SubmitError)
          : "unavailable",
      };
    }
    const raw = data as { rank: number; is_record: boolean };
    return { ok: true, rank: raw.rank, isRecord: raw.is_record };
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

/**
 * ¿La puntuación merece la pantalla de iniciales? (FR-004): supera el mejor de este navegador
 * o entra en el top 10 histórico. Sin datos del servicio, cualquier puntuación > 0 califica
 * (el guardado mostrará el error y permitirá reintentar).
 */
export function qualifies(score: number, summary: GameSummary | null) {
  if (score <= 0 || summary?.status === "not-accepted") return false;
  if (!summary || summary.status !== "ok") return true;
  const beatsMine = summary.myBest === null || score > summary.myBest;
  const entersTop10 =
    summary.top10Threshold === null || score > summary.top10Threshold;
  return beatsMine || entersTop10;
}

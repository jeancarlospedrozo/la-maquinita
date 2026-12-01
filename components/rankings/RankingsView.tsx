"use client";

import { useEffect, useState } from "react";
import { PlayerInitials, SegmentedTabs } from "@/components/ui";
import { games, getGame, pad2 } from "@/lib/data";
import {
  compactScore,
  fetchGlobalRecords,
  fetchLeaderboard,
  fmtDate,
  fmtScore,
  type GlobalRecord,
  type Period,
  periodLabels,
  type ScoreRow,
} from "@/lib/leaderboard";

const SCOPES = ["Global", "Por juego", "Amigos"] as const;
const PERIODS: Period[] = ["today", "week", "month", "all"];
const PERIOD_LABELS = PERIODS.map((p) => periodLabels[p]);
const PAGE = 20;
type Scope = (typeof SCOPES)[number];

const COLS = "lg:grid-cols-[80px_1fr_220px_180px_140px]";

/** Estilo del podio por posición (orden visual 2-1-3). */
const PODIUM = {
  1: { color: "#FFD60A", glow: "rgba(255,214,10,.35)" },
  2: { color: "#00E5FF", glow: "rgba(0,229,255,.35)" },
  3: { color: "#FF2E88", glow: "rgba(255,46,136,.35)" },
} as const;

/** Fila de la tabla: una puntuación con el juego al que pertenece. */
type TableRow = ScoreRow & { gameSlug: string };

type View =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "not-accepted" }
  | {
      status: "ok";
      rows: TableRow[];
      /** Fila propia que se muestra en "Tu posición". */
      mine: TableRow | null;
      hasMore: boolean;
    };

const gameName = (slug: string) => getGame(slug)?.name ?? slug;

export function RankingsView() {
  const [scope, setScope] = useState<Scope>("Global");
  const [period, setPeriod] = useState<Period>("week");
  const [game, setGame] = useState("ladrillazo");
  const [loaded, setLoaded] = useState<{ key: string; view: View } | null>(
    null,
  );
  const [loadingMore, setLoadingMore] = useState(false);
  const key = `${scope}|${game}|${period}`;

  useEffect(() => {
    if (scope === "Amigos") return;
    let cancelled = false;
    const load = async (): Promise<View> => {
      if (scope === "Global") {
        const r = await fetchGlobalRecords(period);
        if (r.status !== "ok") return r;
        return {
          status: "ok",
          rows: r.rows,
          mine: r.rows.find((x: GlobalRecord) => x.isMine) ?? null,
          hasMore: false,
        };
      }
      const r = await fetchLeaderboard(game, period, { limit: PAGE });
      if (r.status !== "ok") return r;
      return {
        status: "ok",
        rows: r.rows.map((x) => ({ ...x, gameSlug: game })),
        mine: r.myBest ? { ...r.myBest, gameSlug: game } : null,
        hasMore: r.hasMore,
      };
    };
    load().then((view) => {
      if (!cancelled) setLoaded({ key, view });
    });
    return () => {
      cancelled = true;
    };
  }, [scope, game, period, key]);

  const view: View = loaded?.key === key ? loaded.view : { status: "loading" };

  const loadMore = async () => {
    if (view.status !== "ok" || loadingMore) return;
    setLoadingMore(true);
    const r = await fetchLeaderboard(game, period, {
      limit: PAGE,
      offset: view.rows.length,
    });
    setLoadingMore(false);
    if (r.status !== "ok") return;
    setLoaded((cur) =>
      cur?.key === key && cur.view.status === "ok"
        ? {
            key,
            view: {
              ...cur.view,
              rows: [
                ...cur.view.rows,
                ...r.rows.map((x) => ({ ...x, gameSlug: game })),
              ],
              hasMore: r.hasMore,
            },
          }
        : cur,
    );
  };

  const perGame = scope === "Por juego";
  const rows = view.status === "ok" ? view.rows : [];
  const podium = perGame ? rows.filter((r) => r.rank <= 3) : [];
  const table = perGame ? rows.filter((r) => r.rank > 3) : rows;
  const mine = view.status === "ok" ? view.mine : null;

  return (
    <div className="flex flex-col">
      {/* Cabecera */}
      <div className="flex flex-col gap-4 px-5 pt-5 lg:flex-row lg:items-end lg:gap-6 lg:px-12 lg:pt-12">
        <div className="flex flex-col gap-4 lg:gap-5">
          <h1
            className="font-pixel text-[26px] lg:text-[44px]"
            style={{ textShadow: "0 0 14px rgba(255,214,10,.45)" }}
          >
            Rankings
          </h1>
          <div
            role="tablist"
            className="flex gap-5 border-b border-line text-sm font-medium lg:gap-7 lg:border-b-0 lg:text-base"
          >
            {SCOPES.map((s) => (
              <button
                key={s}
                role="tab"
                type="button"
                aria-selected={s === scope}
                onClick={() => setScope(s)}
                className={`-mb-px border-b-2 pb-2.5 ${s === scope ? "border-cyan text-cyan" : "border-transparent text-muted hover:text-text"}`}
              >
                {s}
              </button>
            ))}
            <label className="relative ml-auto pb-2.5 text-text lg:hidden">
              <span className="sr-only">Periodo</span>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as Period)}
                className="appearance-none bg-transparent pr-4 outline-none"
              >
                {PERIODS.map((p) => (
                  <option key={p} value={p} className="bg-panel">
                    {periodLabels[p]}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-0">▾</span>
            </label>
          </div>
        </div>
        <div className="flex items-center gap-4 lg:mb-2.5 lg:ml-auto">
          {perGame && (
            <label className="relative flex items-center gap-2 text-sm text-muted">
              Juego
              <select
                value={game}
                onChange={(e) => setGame(e.target.value)}
                className="appearance-none rounded border border-line bg-panel py-2 pr-7 pl-3 text-text outline-none focus:border-cyan"
              >
                {games.map((g) => (
                  <option key={g.slug} value={g.slug} className="bg-panel">
                    {g.name}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-2.5 text-text">
                ▾
              </span>
            </label>
          )}
          <SegmentedTabs
            options={PERIOD_LABELS}
            value={periodLabels[period]}
            onChange={(label) =>
              setPeriod(
                PERIODS.find((p) => periodLabels[p] === label) ?? "week",
              )
            }
            itemClassName="px-4"
            className="hidden border border-line bg-panel lg:flex"
          />
        </div>
      </div>

      {scope === "Amigos" ? (
        <Notice>Los amigos llegarán con las cuentas de jugador.</Notice>
      ) : view.status === "loading" ? (
        <TableSkeleton />
      ) : view.status === "unavailable" ? (
        <Notice>Clasificación no disponible ahora mismo.</Notice>
      ) : view.status === "not-accepted" ? (
        <Notice>Próximamente: este juego aún no guarda récords.</Notice>
      ) : rows.length === 0 ? (
        <Notice>Aún no hay récords en este periodo.</Notice>
      ) : (
        <>
          {/* Podio (solo por juego: los récords de juegos distintos no se comparan) */}
          {podium.length > 0 && (
            <div className="mx-auto grid w-full max-w-[1000px] grid-cols-[1fr_1.1fr_1fr] items-end gap-2 px-5 pt-7 lg:grid-cols-[1fr_1.15fr_1fr] lg:gap-6 lg:px-12 lg:pt-14">
              {([2, 1, 3] as const).map((pos) => {
                const p = podium.find((r) => r.rank === pos);
                if (!p) return <div key={pos} />;
                const { color, glow } = PODIUM[pos];
                const first = pos === 1;
                return (
                  <div
                    key={pos}
                    className="flex flex-col items-center gap-1.5 lg:gap-3.5"
                  >
                    <span
                      className={`grid place-items-center rounded border-2 bg-line font-pixel text-[11px] lg:rounded-md lg:border-[3px] lg:text-base ${
                        first ? "size-11 lg:size-[84px]" : "size-11 lg:size-16"
                      }`}
                      style={{
                        borderColor: color,
                        boxShadow: `0 0 20px ${glow}`,
                      }}
                    >
                      {p.initials}
                    </span>
                    <div className="flex flex-col items-center gap-0.5">
                      <span className="text-xs font-semibold lg:text-lg">
                        {p.initials}
                        {p.isMine && " (tú)"}
                      </span>
                      <span className="hidden text-[13px] text-muted lg:block">
                        {gameName(p.gameSlug)}
                      </span>
                    </div>
                    <span
                      className="font-mono text-xs lg:text-2xl"
                      style={{ color }}
                    >
                      <span className="lg:hidden">{compactScore(p.score)}</span>
                      <span className="hidden lg:inline">
                        {fmtScore(p.score)}
                      </span>
                    </span>
                    <div
                      className={`grid w-full place-items-start justify-center rounded-t border-[1.5px] border-b-0 pt-2 font-pixel text-2xl lg:rounded-t-md lg:pt-4 lg:text-[44px] ${
                        pos === 1
                          ? "h-[90px] lg:h-[180px]"
                          : pos === 2
                            ? "h-16 lg:h-[130px]"
                            : "h-12 lg:h-[100px]"
                      }`}
                      style={{
                        background: `linear-gradient(180deg,${glow},transparent)`,
                        borderColor: color,
                        color,
                        textShadow: `0 0 16px ${color}`,
                      }}
                    >
                      {pos}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tabla */}
          {table.length > 0 && (
            <div
              className={`px-5 pt-4 pb-4 lg:px-12 lg:pb-0 ${podium.length > 0 ? "lg:pt-0" : "lg:pt-10"}`}
            >
              <div className="lg:overflow-hidden lg:rounded-md lg:border lg:border-line">
                <TableHeader />
                <ol>
                  {table.map((r) => (
                    <li
                      key={`${r.gameSlug}-${r.rank}`}
                      className={`grid grid-cols-[30px_32px_1fr_auto] items-center gap-2.5 border-b border-line py-2.5 lg:gap-4 lg:border-t lg:border-b-0 lg:px-6 lg:py-3.5 lg:hover:bg-panel ${COLS}`}
                      style={
                        r.isMine
                          ? { background: "rgba(255,46,136,.14)" }
                          : undefined
                      }
                    >
                      <span className="font-mono text-[13px] text-muted lg:text-base">
                        {pad2(r.rank)}
                      </span>
                      <span className="lg:hidden">
                        <PlayerInitials initials={r.initials} size={32} />
                      </span>
                      <div className="flex flex-col lg:flex-row lg:items-center lg:gap-3">
                        <span className="hidden lg:block">
                          <PlayerInitials initials={r.initials} />
                        </span>
                        <span className="text-sm font-medium lg:text-base lg:font-semibold">
                          {r.initials}
                          {r.isMine && " (tú)"}
                        </span>
                        <span className="text-[11px] text-muted lg:hidden">
                          {gameName(r.gameSlug)}
                        </span>
                      </div>
                      <span className="hidden text-[15px] text-muted lg:block">
                        {gameName(r.gameSlug)}
                      </span>
                      <span className="text-right font-mono text-sm text-gold lg:text-[17px]">
                        {fmtScore(r.score)}
                      </span>
                      <span className="hidden text-right font-mono text-[13px] text-muted lg:block">
                        {fmtDate(r.createdAt)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
          {view.hasMore ? (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="flex justify-center px-12 pt-6 pb-12 font-mono text-sm text-cyan hover:text-text disabled:text-muted"
            >
              {loadingMore ? "Cargando…" : "Cargar más ↓"}
            </button>
          ) : (
            <div className="hidden pb-12 lg:block" />
          )}
        </>
      )}

      {/* Tu posición (fija abajo) */}
      {scope !== "Amigos" && mine && (
        <div
          id="tu-posicion"
          className={`sticky bottom-[76px] z-20 mx-3 mb-3 grid grid-cols-[44px_32px_1fr_auto] items-center gap-2.5 rounded-md border-[1.5px] border-pink bg-panel p-3 lg:bottom-0 lg:mx-12 lg:mb-8 lg:gap-4 lg:px-6 lg:py-[18px] ${COLS}`}
          style={{ boxShadow: "0 0 30px rgba(255,46,136,.3)" }}
        >
          <span className="font-mono text-sm font-bold text-pink lg:text-lg">
            #{mine.rank}
          </span>
          <span className="lg:hidden">
            <PlayerInitials initials={mine.initials} size={32} highlight />
          </span>
          <div className="flex items-center gap-3">
            <span className="hidden lg:block">
              <PlayerInitials initials={mine.initials} highlight />
            </span>
            <span className="text-sm font-semibold lg:text-base">
              <span className="lg:hidden">Tu posición</span>
              <span className="hidden lg:inline">Tú · {mine.initials}</span>
            </span>
          </div>
          <span className="hidden text-[15px] text-muted lg:block">
            {gameName(mine.gameSlug)}
          </span>
          <span className="text-right font-mono text-sm text-gold lg:text-[17px]">
            {fmtScore(mine.score)}
          </span>
          <span className="hidden text-right font-mono text-[13px] text-muted lg:block">
            {fmtDate(mine.createdAt)}
          </span>
        </div>
      )}
    </div>
  );
}

function TableHeader() {
  return (
    <div
      className={`hidden gap-4 bg-panel px-6 py-3.5 font-mono text-xs tracking-[1.5px] text-muted lg:grid ${COLS}`}
    >
      <span>POS</span>
      <span>JUGADOR</span>
      <span>JUEGO</span>
      <span className="text-right">PUNTUACIÓN</span>
      <span className="text-right">FECHA</span>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div
      className="px-5 pt-7 pb-12 lg:px-12 lg:pt-14"
      aria-busy="true"
      role="status"
    >
      <span className="sr-only">Cargando clasificación…</span>
      <div className="lg:overflow-hidden lg:rounded-md lg:border lg:border-line">
        <TableHeader />
        {Array.from({ length: 7 }, (_, i) => (
          <div
            key={i}
            aria-hidden
            className={`grid grid-cols-[30px_32px_1fr_auto] items-center gap-2.5 border-b border-line py-2.5 lg:gap-4 lg:border-t lg:border-b-0 lg:px-6 lg:py-3.5 ${COLS}`}
          >
            <span className="lm-stripes h-3.5 rounded-sm" />
            <span className="lm-stripes size-8 rounded lg:hidden" />
            <span className="lm-stripes h-3.5 w-32 rounded-sm" />
            <span className="lm-stripes hidden h-3.5 w-24 rounded-sm lg:block" />
            <span className="lm-stripes h-3.5 w-16 justify-self-end rounded-sm" />
            <span className="lm-stripes hidden h-3.5 w-12 justify-self-end rounded-sm lg:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Notice({ children }: { children: string }) {
  return (
    <p className="mx-5 mt-7 mb-12 rounded-md border border-line bg-panel px-6 py-10 text-center text-muted lg:mx-12 lg:mt-14">
      {children}
    </p>
  );
}

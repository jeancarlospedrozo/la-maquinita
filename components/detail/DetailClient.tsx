"use client";

import { useEffect, useState } from "react";
import { SegmentedTabs, Stat } from "@/components/ui";
import { pad2, positionColor } from "@/lib/data";
import {
  fetchGameSummary,
  fetchLeaderboard,
  fmtScore,
  type GameSummary,
  type LeaderboardResult,
  type Period,
  periodLabels,
  type ScoreRow,
} from "@/lib/leaderboard";
import { useFavorites } from "@/lib/useFavorites";

export function FavShareButtons({
  slug,
  name,
}: {
  slug: string;
  name: string;
}) {
  const { isFav, toggle } = useFavorites();
  const [copied, setCopied] = useState(false);
  const fav = isFav(slug);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }
    } catch {}
  };

  return (
    <div className="hidden gap-3 lg:flex">
      <button
        type="button"
        onClick={() => toggle(slug)}
        aria-pressed={fav}
        className={`flex h-11 flex-1 items-center justify-center rounded text-sm font-semibold ${
          fav ? "lm-btn-ghost" : "border border-line hover:border-cyan"
        }`}
      >
        {fav ? "♥ En favoritos" : "♡ Añadir a favoritos"}
      </button>
      <button
        type="button"
        onClick={share}
        className="flex h-11 flex-1 items-center justify-center rounded border border-line text-sm font-medium hover:border-cyan"
      >
        {copied ? "¡Enlace copiado!" : "Compartir"}
      </button>
    </div>
  );
}

const PERIODS: Period[] = ["today", "week", "all"];
const PERIOD_LABELS = PERIODS.map((p) => periodLabels[p]);

/** Clasificación real del juego por periodo (ficha del juego). */
export function GameLeaderboard({
  slug,
  short = false,
}: {
  slug: string;
  short?: boolean;
}) {
  const [period, setPeriod] = useState<Period>("week");
  const [loaded, setLoaded] = useState<{
    period: Period;
    result: LeaderboardResult;
  } | null>(null);
  const size = short ? 5 : 10;

  useEffect(() => {
    let cancelled = false;
    fetchLeaderboard(slug, period, { limit: size }).then((result) => {
      if (!cancelled) setLoaded({ period, result });
    });
    return () => {
      cancelled = true;
    };
  }, [slug, period, size]);

  // Mientras llega el periodo pedido, se muestra el esqueleto.
  const result = loaded?.period === period ? loaded.result : null;

  return (
    <div className="flex flex-col gap-3">
      {!short && <h2 className="font-pixel text-[22px]">Leaderboard</h2>}
      <SegmentedTabs
        options={PERIOD_LABELS}
        value={periodLabels[period]}
        onChange={(label) =>
          setPeriod(PERIODS.find((p) => periodLabels[p] === label) ?? "week")
        }
        className={short ? "mt-2 bg-panel text-[13px]" : "bg-ink"}
      />
      <LeaderboardBody result={result} short={short} size={size} />
    </div>
  );
}

function LeaderboardBody({
  result,
  short,
  size,
}: {
  result: LeaderboardResult | null;
  short: boolean;
  size: number;
}) {
  const rowClass = `grid items-center rounded-[3px] ${
    short
      ? "grid-cols-[28px_1fr_auto] gap-2.5 p-2"
      : "grid-cols-[32px_1fr_auto] gap-3 px-2 py-[9px]"
  }`;
  const text = short ? "text-sm" : "text-[15px]";

  if (result === null) {
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">Cargando clasificación…</span>
        <ol className="flex flex-col" aria-hidden>
          {Array.from({ length: size }, (_, i) => (
            <li key={i} className={rowClass}>
              <span className="lm-stripes h-3.5 rounded-sm" />
              <span className="lm-stripes h-3.5 w-24 rounded-sm" />
              <span className="lm-stripes h-3.5 w-14 rounded-sm" />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (result.status !== "ok" || result.rows.length === 0) {
    const message =
      result.status === "not-accepted"
        ? "Próximamente: este juego aún no guarda récords."
        : result.status === "unavailable"
          ? "Clasificación no disponible ahora mismo."
          : "Aún no hay récords. ¡Pon el primero!";
    return (
      <p className={`px-2 py-6 text-center text-muted ${text}`}>{message}</p>
    );
  }

  const { rows, myBest } = result;
  const shown: ScoreRow[] =
    myBest && !rows.some((r) => r.rank === myBest.rank)
      ? [...rows, myBest]
      : rows;

  return (
    <ol className="flex flex-col">
      {shown.map((r) => {
        const outside = r.rank > rows.length;
        return (
          <li
            key={r.rank}
            className={rowClass}
            style={{
              background: r.isMine ? "rgba(255,46,136,.14)" : "transparent",
            }}
          >
            <span
              className={`font-mono ${short ? "text-[13px]" : "text-sm"}`}
              style={{
                color: outside ? "#FF2E88" : positionColor(r.rank - 1),
              }}
            >
              {outside ? `#${r.rank}` : pad2(r.rank)}
            </span>
            <span className={`font-medium ${text}`}>
              {r.initials}
              {r.isMine && " (tú)"}
            </span>
            <span className={`font-mono text-gold ${text}`}>
              {fmtScore(r.score)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** "Tu mejor" de la ficha: el mejor récord guardado desde este navegador. */
export function PersonalBest({ slug }: { slug: string }) {
  const [summary, setSummary] = useState<GameSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchGameSummary(slug).then((s) => {
      if (!cancelled) setSummary(s);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const best = summary?.status === "ok" ? summary.myBest : null;
  return (
    <Stat value={best === null ? "—" : fmtScore(best)} label="tu mejor" gold />
  );
}

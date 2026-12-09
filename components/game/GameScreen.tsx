"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Blink } from "@/components/ui";
import type { GameControls } from "@/lib/data";
import {
  fetchGameSummary,
  fmtScore,
  qualifies,
  submitErrorText,
  submitScore,
  type GameSummary,
  type SubmitError,
} from "@/lib/leaderboard";
import { getLastInitials, setLastInitials } from "@/lib/player";
import { useSkin } from "@/lib/skin";
import type {
  EngineEvents,
  EngineHandle,
  EngineInput,
  EnginePhase,
  EngineStats,
} from "@/lib/games/engine";
import { engines, type EngineDef, type EngineKey } from "./engines";
import { SkinPicker } from "./SkinPicker";

/**
 * Pantalla de juego (modo foco). Gestiona los estados del diseño:
 * carga → inicio → jugando ⇄ pausa → game over | nuevo récord.
 *
 * Con `engine`, el área de juego monta el motor real (ver ./engines.ts) y la
 * pantalla refleja los marcadores que declara (puntos y vidas, líneas o nivel),
 * su fase, la forma de su pantalla y su cruceta. Sin él, un modo demo simula la
 * partida para poder recorrer todos los estados.
 */

type State =
  "loading" | "error" | "start" | "playing" | "pause" | "over" | "record";

const MAX_LIVES = 3;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_".split("");

const fmtHud = (n: number) =>
  String(n)
    .padStart(6, "0")
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const EMPTY_INITIALS = ["_", "_", "_"];
type SaveStatus = "idle" | "saving" | "error";
type StatKey = EngineDef["stats"][number];
type PadButtons = EngineDef["touch"];

/** Marcadores del modo demo (y por defecto). */
const DEMO_STATS: StatKey[] = ["lives", "level"];

/** Clases literales por forma de pantalla en móvil (Tailwind solo ve clases completas). */
const SCREEN_CLASSES: Record<EngineDef["mobileAspect"], string> = {
  "4/3": "aspect-[4/3] [:fullscreen_&]:w-[min(100%,calc((100dvh-15rem)*4/3))]",
  "3/4":
    "aspect-[3/4] [:fullscreen_&]:w-[min(100%,calc((100dvh-15rem)*3/4))] lg:[:fullscreen_&]:w-[min(100%,calc((100dvh-15rem)*4/3))]",
};

/** Marcadores al empezar una partida: solo los que el juego declara. */
function initialStats(list: StatKey[]): EngineStats {
  return {
    score: 0,
    ...(list.includes("lives") && { lives: MAX_LIVES }),
    ...(list.includes("lines") && { lines: 0 }),
    ...(list.includes("level") && { level: 1 }),
  };
}

export function GameScreen({
  slug,
  name,
  engine,
  controls,
}: {
  slug: string;
  name: string;
  /** Motor real del juego; sin él se usa el modo demo. */
  engine?: EngineKey;
  controls: GameControls;
}) {
  const [state, setState] = useState<State>("loading");
  const [progress, setProgress] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  // Récord global y personal reales; `null` mientras cargan.
  const [summary, setSummary] = useState<GameSummary | null>(null);
  const [sound, setSound] = useState(true);
  const [initials, setInitials] = useState(EMPTY_INITIALS);
  const [cursor, setCursor] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [saveError, setSaveError] = useState<SubmitError | null>(null);
  const cabinetRef = useRef<HTMLDivElement>(null);
  const [finalScore, setFinalScore] = useState(0);
  // --- Modo motor ---
  const engineRef = useRef<EngineHandle | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const def = engine ? engines[engine] : null;
  const statList = def?.stats ?? DEMO_STATS;
  const [stats, setStats] = useState<EngineStats>(() => initialStats(statList));
  const [enginePhase, setEnginePhase] = useState<EnginePhase>("idle");
  const [won, setWon] = useState(false);
  const Canvas = def?.Canvas ?? null;
  // Aspecto del juego (solo juegos con motor); se recuerda por juego en este navegador.
  const [skin, setSkin] = useSkin(slug);
  const credit = def?.credit;
  const Notice = def?.Notice;
  const hasSound = def?.sound ?? true;

  // --- Carga simulada de assets (solo modo demo) ---
  useEffect(() => {
    if (engine || state !== "loading") return;
    if (progress >= 14) {
      const done = setTimeout(() => setState("start"), 250);
      return () => clearTimeout(done);
    }
    const t = setTimeout(() => setProgress((p) => p + 1), 90);
    return () => clearTimeout(t);
  }, [engine, state, progress]);

  useEffect(() => {
    let cancelled = false;
    fetchGameSummary(slug).then((s) => {
      if (!cancelled) setSummary(s);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const myBest = summary?.status === "ok" ? summary.myBest : null;

  const endGame = useCallback(
    (final: number) => {
      setFinalScore(final);
      setSaved(false);
      setSaveStatus("idle");
      setSaveError(null);
      // Solo los juegos con motor guardan récords (FR-003) y solo si la puntuación califica (FR-004).
      if (engine && qualifies(final, summary)) {
        const last = getLastInitials();
        setInitials(last ? last.split("") : EMPTY_INITIALS);
        setCursor(last ? 2 : 0);
        setState("record");
      } else {
        setState("over");
      }
    },
    [engine, summary],
  );

  const start = useCallback(() => {
    setScore(0);
    setLives(MAX_LIVES);
    setStats(initialStats(statList));
    setWon(false);
    const handle = engineRef.current;
    if (handle) {
      if (state === "start") handle.start();
      else handle.restart();
    }
    setState("playing");
  }, [state, statList]);

  // --- Modo demo: puntos continuos, una vida menos cada ~6 s ---
  useEffect(() => {
    if (engine || state !== "playing") return;
    const tick = setInterval(
      () => setScore((s) => s + 137 + Math.floor(Math.random() * 400)),
      100,
    );
    const hit = setInterval(() => setLives((l) => l - 1), 6000);
    return () => {
      clearInterval(tick);
      clearInterval(hit);
    };
  }, [engine, state]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- transición al quedarse sin vidas
    if (!engine && state === "playing" && lives <= 0) endGame(score);
  }, [engine, lives, state, score, endGame]);

  // --- Modo motor: eventos del motor → estado de la pantalla ---
  const engineEvents: EngineEvents = {
    onProgress: (loaded, total) =>
      setProgress(Math.round((loaded / total) * 14)),
    onReady: () => {
      setEngineReady(true);
      setState((s) => (s === "loading" ? "start" : s));
    },
    onError: () => setState("error"),
    onStats: setStats,
    onPhase: setEnginePhase,
    onEnd: (result) => {
      setWon(result.won);
      endGame(result.score);
    },
  };

  // La pausa de la pantalla congela el motor; al volver a jugar, se reanuda.
  useEffect(() => {
    const handle = engineRef.current;
    if (!handle) return;
    if (state === "pause") handle.pause();
    else if (state === "playing") handle.resume();
  }, [state]);

  useEffect(() => {
    engineRef.current?.setMuted(!sound);
  }, [sound, engineReady]);

  // Pausa automática al cambiar de pestaña, perder el foco o salir de pantalla
  // completa (en pantalla completa, Escape la cierra antes de llegar al juego).
  useEffect(() => {
    if (!engine || state !== "playing") return;
    const pause = () => setState("pause");
    const onVisibility = () => {
      if (document.visibilityState === "hidden") pause();
    };
    const onFullscreen = () => {
      if (!document.fullscreenElement) pause();
    };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("blur", pause);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("blur", pause);
    };
  }, [engine, state]);

  const retryAssets = useCallback(() => {
    setProgress(0);
    setState("loading");
    engineRef.current?.retryAssets();
  }, []);

  const togglePause = useCallback(() => {
    setState((s) =>
      s === "playing" ? "pause" : s === "pause" ? "playing" : s,
    );
  }, []);

  const initialsComplete = !initials.includes("_");

  const saveRecord = useCallback(async () => {
    if (saveStatus === "saving" || !initialsComplete) return;
    const value = initials.join("");
    setSaveStatus("saving");
    setSaveError(null);
    const result = await submitScore({
      game: slug,
      initials: value,
      score: finalScore,
    });
    if (!result.ok) {
      setSaveStatus("error");
      setSaveError(result.error);
      return;
    }
    setLastInitials(value);
    // Récord global y personal al día (también si el resumen inicial había fallado).
    fetchGameSummary(slug).then(setSummary);
    setSaved(true);
    setSaveStatus("idle");
    setState("over");
  }, [saveStatus, initialsComplete, initials, slug, finalScore]);

  const skipSave = useCallback(() => {
    setSaveStatus("idle");
    setSaveError(null);
    setState("over");
  }, []);

  const fullscreen = useCallback(() => {
    const el = cabinetRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  }, []);

  // --- Teclado ---
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Elegir aspecto con el teclado nunca empieza ni reinicia una partida.
      if ((e.target as Element | null)?.closest?.("[data-skin-picker]")) return;
      if (state === "start" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        start();
      } else if (
        (state === "playing" || state === "pause") &&
        (e.key === "p" || e.key === "P" || e.key === "Escape")
      ) {
        togglePause();
      } else if (state === "over" && e.key === "Enter") {
        start();
      } else if (state === "record" && saveStatus !== "saving") {
        const cycle = (d: number) =>
          setInitials((arr) =>
            arr.map((ch, i) =>
              i === cursor
                ? ALPHABET[
                    (ALPHABET.indexOf(ch) + d + ALPHABET.length) %
                      ALPHABET.length
                  ]
                : ch,
            ),
          );
        if (e.key === "ArrowUp") cycle(-1);
        else if (e.key === "ArrowDown") cycle(1);
        else if (e.key === "ArrowLeft") setCursor((c) => Math.max(0, c - 1));
        else if (e.key === "ArrowRight") setCursor((c) => Math.min(2, c + 1));
        else if (e.key === "Enter") saveRecord();
        else if (/^[a-z0-9]$/i.test(e.key)) {
          setInitials((arr) =>
            arr.map((ch, i) => (i === cursor ? e.key.toUpperCase() : ch)),
          );
          setCursor((c) => Math.min(2, c + 1));
        } else return;
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, cursor, start, togglePause, saveRecord, saveStatus]);

  const ended = state === "over" || state === "record";
  const shownScore = ended ? finalScore : engine ? stats.score : score;
  const currentLives = engine ? (stats.lives ?? 0) : lives;
  const shownLives = ended ? (won ? currentLives : 0) : currentLives;
  const level = String(
    engine
      ? (stats.level ?? 1)
      : Math.min(99, 1 + Math.floor(shownScore / 9000)),
  ).padStart(2, "0");
  const lines = String(stats.lines ?? 0).padStart(3, "0");

  const record = summary?.status === "ok" ? summary.record : null;
  const recordScore =
    summary === null
      ? "—"
      : summary.status === "ok"
        ? record
          ? fmtScore(record.score)
          : "Sin récord"
        : summary.status === "not-accepted"
          ? "Próximamente"
          : "—";
  const recordLine =
    summary?.status === "ok"
      ? record
        ? `Récord global ${fmtScore(record.score)} · ${record.initials}`
        : "Aún no hay récord: ¡pon el primero!"
      : summary?.status === "not-accepted"
        ? "Récords próximamente"
        : null;

  const overlay = (
    <Overlay
      state={state}
      name={name}
      progress={progress}
      finalScore={finalScore}
      myBest={myBest}
      saved={saved}
      recordLine={recordLine}
      initials={initials}
      initialsComplete={initialsComplete}
      saveStatus={saveStatus}
      saveError={saveError}
      onSkipSave={skipSave}
      cursor={cursor}
      tip={controls.tip}
      won={won}
      onRetryAssets={retryAssets}
      onStart={start}
      onResume={togglePause}
      onRestart={start}
      onSave={saveRecord}
      onPickSlot={setCursor}
      slug={slug}
      skinPicker={
        def ? <SkinPicker value={skin} onChange={setSkin} /> : undefined
      }
    />
  );

  return (
    <div className="flex min-h-full flex-1 flex-col bg-deep">
      {/* Barra superior (escritorio) */}
      <div className="hidden h-[52px] items-center gap-5 border-b border-panel px-8 text-sm text-muted lg:flex">
        <Link href={`/juegos/${slug}`} className="text-cyan hover:text-text">
          ← Salir
        </Link>
        <span className="lm-logo-glow font-pixel text-sm text-text">
          LA MAQUINITA
        </span>
        <span className="ml-auto">
          Modo foco · la navegación se oculta mientras juegas
        </span>
      </div>
      {/* Barra superior (móvil) */}
      <div className="flex h-11 items-center gap-3 px-4 text-sm lg:hidden">
        <Link href={`/juegos/${slug}`} aria-label="Salir" className="text-cyan">
          ←
        </Link>
        <span className="lm-logo-glow font-pixel text-sm uppercase">
          {name}
        </span>
        <span className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={togglePause}
            aria-label="Pausa"
            className="grid size-[34px] place-items-center rounded border border-line text-xs"
          >
            II
          </button>
          {hasSound && (
            <button
              type="button"
              onClick={() => setSound((v) => !v)}
              aria-label="Sonido"
              aria-pressed={sound}
              className={`grid size-[34px] place-items-center rounded border border-line text-xs ${sound ? "" : "text-muted line-through"}`}
            >
              ♪
            </button>
          )}
        </span>
      </div>
      {/* HUD móvil */}
      <div className="flex items-center gap-4 px-4 py-2 font-mono lg:hidden">
        <span className="flex-1 text-2xl text-gold">{fmtHud(shownScore)}</span>
        {statList.map((key) =>
          key === "lives" ? (
            <Lives key={key} lives={shownLives} size={14} />
          ) : (
            <span key={key} className="text-[13px] text-cyan">
              {key === "lines" ? `LN ${lines}` : `LV ${level}`}
            </span>
          ),
        )}
      </div>

      <div className="mx-auto w-full max-w-[1440px] lg:grid lg:grid-cols-[240px_1fr_240px] lg:items-center lg:gap-8 lg:px-12 lg:pt-10 lg:pb-14">
        {/* HUD izquierdo */}
        <div className="hidden flex-col gap-4 lg:flex">
          <HudBox label="PUNTUACIÓN">
            <span
              className="font-mono text-[34px] text-gold"
              style={{ textShadow: "0 0 12px rgba(255,214,10,.5)" }}
            >
              {fmtHud(shownScore)}
            </span>
          </HudBox>
          {statList.map((key) =>
            key === "lives" ? (
              <HudBox key={key} label="VIDAS">
                <Lives lives={shownLives} size={22} />
              </HudBox>
            ) : (
              <HudBox key={key} label={key === "lines" ? "LÍNEAS" : "NIVEL"}>
                <span className="font-pixel text-[28px] text-cyan">
                  {key === "lines" ? lines : level}
                </span>
              </HudBox>
            ),
          )}
        </div>

        {/* Cabina */}
        <div
          ref={cabinetRef}
          className="flex flex-col gap-[18px] lg:rounded-t-[18px] lg:rounded-b-lg lg:border-2 lg:border-line lg:px-7 lg:pt-5 lg:pb-7"
          style={{
            background: "linear-gradient(180deg,#1A1033,#120B24)",
            boxShadow: "0 0 60px rgba(255,46,136,.18)",
          }}
        >
          <div
            className="hidden h-14 place-items-center rounded-md border-[1.5px] border-pink bg-ink font-pixel text-[26px] tracking-[2px] uppercase lg:grid"
            style={{
              textShadow: "0 0 6px #FF2E88,0 0 20px rgba(255,46,136,.8)",
              boxShadow: "inset 0 0 20px rgba(255,46,136,.25)",
            }}
          >
            {name}
          </div>
          <div
            className={`relative mx-3 my-2 overflow-hidden rounded-lg border-[6px] border-[#050509] lg:m-0 lg:aspect-[4/3] lg:rounded-[10px] lg:border-[10px] ${
              def
                ? `bg-black [:fullscreen_&]:mx-auto ${SCREEN_CLASSES[def.mobileAspect]}`
                : "lm-stripes-dark aspect-[3/4]"
            }`}
            style={{ boxShadow: "inset 0 0 60px rgba(0,0,0,.9)" }}
          >
            {Canvas ? (
              <div className="absolute inset-0">
                <Canvas
                  skin={skin}
                  events={engineEvents}
                  onHandle={(handle) => (engineRef.current = handle)}
                />
              </div>
            ) : (
              <span className="absolute bottom-3 left-3.5 font-mono text-[11px] text-muted">
                canvas del juego{state === "playing" ? " · demo" : ""}
              </span>
            )}
            {Notice && state === "playing" && (
              <Notice
                phase={enginePhase}
                stats={stats}
                onPress={(input) => engineRef.current?.press(input)}
              />
            )}
            {overlay}
          </div>
          {credit && (
            <p className="mx-3 -mt-3 text-right font-mono text-[11px] text-muted lg:mx-0 lg:-mt-2">
              {credit}
            </p>
          )}
          <div className="hidden justify-center gap-2.5 lg:flex">
            <CtrlButton
              onClick={togglePause}
              disabled={state !== "playing" && state !== "pause"}
            >
              II Pausa
            </CtrlButton>
            {hasSound && (
              <CtrlButton
                onClick={() => setSound((v) => !v)}
              >{`♪  Sonido${sound ? "" : " (off)"}`}</CtrlButton>
            )}
            <CtrlButton onClick={fullscreen}>⤢ Pantalla completa</CtrlButton>
            <CtrlButton
              onClick={start}
              disabled={state === "loading" || state === "error"}
            >
              ↻ Reiniciar
            </CtrlButton>
          </div>
        </div>

        {/* HUD derecho */}
        <div className="hidden flex-col gap-4 lg:flex">
          <HudBox label="TU RÉCORD">
            <span className="font-mono text-[26px]">
              {myBest === null ? "—" : fmtScore(myBest)}
            </span>
          </HudBox>
          <div
            className="flex flex-col gap-1.5 rounded-md border border-gold bg-ink p-5"
            style={{ boxShadow: "0 0 16px rgba(255,214,10,.2)" }}
          >
            <span className="font-mono text-[11px] tracking-[1.5px] text-muted">
              RÉCORD GLOBAL
            </span>
            <span className="font-mono text-[26px] text-gold">
              {recordScore}
            </span>
            {record && (
              <span className="text-[13px] text-muted">{record.initials}</span>
            )}
          </div>
          <div className="flex flex-col gap-2 rounded-md border border-line bg-ink p-5 text-[13px] text-muted">
            <span className="font-mono text-[11px] tracking-[1.5px]">
              CONTROLES
            </span>
            {controls.hud.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Controles táctiles (móvil) */}
      {def ? (
        <TouchControls
          buttons={def.touch}
          aLabel={def.aLabel}
          onA={
            state === "start"
              ? start
              : state === "playing" && def.touch.a !== "hold"
                ? () => engineRef.current?.press("a")
                : undefined
          }
          onPress={
            state === "playing"
              ? (input) => engineRef.current?.press(input)
              : undefined
          }
          onHold={(input, down) => engineRef.current?.hold(input, down)}
        />
      ) : (
        <TouchControls
          buttons={{
            left: "press",
            right: "press",
            a: "press",
            ...(controls.pad.vertical && { up: "press", down: "press" }),
            ...(controls.pad.b && { b: "press" }),
          }}
          aLabel="A · disparar"
          onA={state === "start" ? start : undefined}
        />
      )}
    </div>
  );
}

function CtrlButton({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-11 items-center gap-2 rounded border border-line bg-ink px-[18px] text-sm font-medium whitespace-pre hover:border-cyan hover:text-cyan disabled:opacity-40 disabled:hover:border-line disabled:hover:text-text"
    >
      {children}
    </button>
  );
}

function HudBox({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-line bg-ink p-5">
      <span className="font-mono text-[11px] tracking-[1.5px] text-muted">
        {label}
      </span>
      {children}
    </div>
  );
}

function Lives({ lives, size }: { lives: number; size: number }) {
  return (
    <div className="flex gap-2" aria-label={`${Math.max(0, lives)} vidas`}>
      {Array.from({ length: MAX_LIVES }, (_, i) => (
        <span
          key={i}
          style={{
            width: size,
            height: size,
            background: i < lives ? "#FF3B3B" : "#2A2347",
            clipPath: "polygon(50% 0,100% 100%,50% 78%,0 100%)",
          }}
        />
      ))}
    </div>
  );
}

function Overlay(p: {
  state: State;
  name: string;
  progress: number;
  finalScore: number;
  myBest: number | null;
  saved: boolean;
  recordLine: string | null;
  initials: string[];
  initialsComplete: boolean;
  saveStatus: SaveStatus;
  saveError: SubmitError | null;
  onSkipSave: () => void;
  cursor: number;
  slug: string;
  tip: string;
  won: boolean;
  onRetryAssets: () => void;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onSave: () => void;
  onPickSlot: (i: number) => void;
  /** Selector de aspecto (solo juegos con motor), en las pantallas de inicio y de fin. */
  skinPicker?: ReactNode;
}) {
  const base =
    "absolute inset-0 flex flex-col items-center justify-center text-center px-4";
  switch (p.state) {
    case "loading":
      return (
        <div className={`${base} gap-5 bg-deep`} role="status">
          <span className="font-pixel text-xl text-cyan lg:text-[28px]">
            CARGANDO
          </span>
          <div className="flex h-[22px] w-full max-w-[360px] gap-[3px] border-2 border-cyan p-[3px]">
            {Array.from({ length: 14 }, (_, i) => (
              <span
                key={i}
                className="flex-1"
                style={{
                  background: i < p.progress ? "#00E5FF" : "transparent",
                }}
              />
            ))}
          </div>
          <span className="font-mono text-xs text-muted lg:text-[13px]">
            {p.tip}
          </span>
        </div>
      );
    case "error":
      return (
        <div className={`${base} gap-5 bg-deep`} role="alert">
          <span
            className="font-pixel text-xl text-danger lg:text-[28px]"
            style={{ textShadow: "0 0 12px rgba(255,59,59,.6)" }}
          >
            NO SE PUDO CARGAR EL JUEGO
          </span>
          <span className="text-sm text-muted">
            Revisa tu conexión e inténtalo de nuevo.
          </span>
          <div className="mt-2 flex gap-3">
            <button
              type="button"
              onClick={p.onRetryAssets}
              autoFocus
              className="lm-btn-primary h-[52px] rounded px-7 font-bold"
            >
              ↻ Reintentar
            </button>
            <Link
              href={`/juegos/${p.slug}`}
              className="lm-btn-ghost grid h-[52px] place-items-center rounded px-6 font-semibold"
            >
              Salir
            </Link>
          </div>
        </div>
      );
    case "start":
      // Toda la pantalla empieza la partida (capa de fondo); el selector de aspecto va encima y
      // no puede estar dentro de un botón.
      return (
        <div className={`${base} gap-7 bg-deep/60`}>
          <button
            type="button"
            onClick={p.onStart}
            aria-label="PRESS START"
            className="absolute inset-0"
          />
          <span className="lm-neon-pink pointer-events-none relative font-pixel text-[32px] leading-none uppercase lg:text-[56px]">
            {p.name}
          </span>
          <Blink className="pointer-events-none relative font-pixel text-lg text-gold lg:text-[26px]">
            PRESS START
          </Blink>
          {p.recordLine && (
            <span className="pointer-events-none relative font-mono text-xs text-muted lg:text-sm">
              {p.recordLine}
            </span>
          )}
          {p.skinPicker && <div className="relative">{p.skinPicker}</div>}
        </div>
      );
    case "pause":
      return (
        <div className={`${base} gap-4 bg-deep/[.82]`}>
          <span
            className="mb-3 font-pixel text-[40px] text-cyan lg:text-5xl"
            style={{ textShadow: "0 0 20px rgba(0,229,255,.7)" }}
          >
            PAUSA
          </span>
          <button
            type="button"
            onClick={p.onResume}
            autoFocus
            className="lm-btn-primary h-[52px] w-full max-w-[280px] rounded font-bold"
          >
            ▶ Continuar
          </button>
          <button
            type="button"
            onClick={p.onRestart}
            className="lm-btn-ghost h-[52px] w-full max-w-[280px] rounded font-semibold"
          >
            Reiniciar
          </button>
          <Link
            href={`/juegos/${p.slug}`}
            className="grid h-[52px] w-full max-w-[280px] place-items-center font-medium text-muted hover:text-text"
          >
            Salir al detalle
          </Link>
        </div>
      );
    case "over": {
      // Con el selector de aspecto, en móvil se juntan los elementos para que todo quepa.
      return (
        <div
          className={`${base} bg-deep/[.85] ${p.skinPicker ? "gap-2 lg:gap-5" : "gap-5"}`}
        >
          {p.won ? (
            <span
              className="font-pixel text-[40px] text-lime lg:text-[64px]"
              style={{
                textShadow: "0 0 8px #39FF14,0 0 30px rgba(57,255,20,.7)",
              }}
            >
              ¡VICTORIA!
            </span>
          ) : (
            <span
              className="font-pixel text-[40px] text-danger lg:text-[64px]"
              style={{
                textShadow: "0 0 8px #FF3B3B,0 0 30px rgba(255,59,59,.7)",
              }}
            >
              GAME OVER
            </span>
          )}
          <div className="flex flex-col items-center gap-1.5">
            <span className="font-mono text-[13px] tracking-[2px] text-muted">
              PUNTUACIÓN FINAL
            </span>
            <span className="font-mono text-4xl text-gold lg:text-5xl">
              {fmtScore(p.finalScore)}
            </span>
            {(p.saved || p.myBest !== null) && (
              <span className="text-sm text-muted">
                {p.saved
                  ? "¡Récord guardado!"
                  : `Tu récord: ${fmtScore(p.myBest ?? 0)} · te faltaron ${fmtScore(Math.max(0, (p.myBest ?? 0) - p.finalScore))}`}
              </span>
            )}
          </div>
          <div className="mt-2 flex gap-3">
            <button
              type="button"
              onClick={p.onRestart}
              autoFocus
              className="lm-btn-primary h-[52px] rounded px-7 font-bold"
            >
              ↻ Reintentar
            </button>
            <Link
              href={`/juegos/${p.slug}`}
              className="lm-btn-ghost grid h-[52px] place-items-center rounded px-6 font-semibold"
            >
              Salir
            </Link>
          </div>
          {p.skinPicker}
          <Blink className="font-pixel text-sm text-gold">
            INSERT COIN TO CONTINUE
          </Blink>
        </div>
      );
    }
    case "record":
      return (
        <div className={`${base} gap-[22px] bg-deep/[.85]`}>
          <span className="lm-pulse font-pixel text-[28px] text-gold lg:text-[44px]">
            ¡NUEVO RÉCORD!
          </span>
          <span
            className="font-mono text-4xl text-lime lg:text-[52px]"
            style={{ textShadow: "0 0 16px rgba(57,255,20,.6)" }}
          >
            {fmtScore(p.finalScore)}
          </span>
          <span className="text-[15px] text-muted">Ingresa tus iniciales</span>
          <div className="flex gap-3.5">
            {p.initials.map((ch, i) => {
              const on = i === p.cursor;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => p.onPickSlot(i)}
                  aria-label={`Inicial ${i + 1}: ${ch}`}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className="text-xs"
                    style={{ color: on ? "#FFD60A" : "#2A2347" }}
                  >
                    ▲
                  </span>
                  <span
                    className={`grid h-[76px] w-16 place-items-center rounded border-2 bg-ink font-pixel text-[40px] ${on && ch === "_" ? "lm-blink" : ""}`}
                    style={{
                      borderColor: on ? "#FFD60A" : "#2A2347",
                      boxShadow: on ? "0 0 16px rgba(255,214,10,.5)" : "none",
                    }}
                  >
                    {ch}
                  </span>
                  <span
                    className="text-xs"
                    style={{ color: on ? "#FFD60A" : "#2A2347" }}
                  >
                    ▼
                  </span>
                </button>
              );
            })}
          </div>
          {p.saveStatus === "error" && p.saveError ? (
            <>
              <p role="alert" className="max-w-[360px] text-sm text-danger">
                {submitErrorText[p.saveError]}
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={p.onSave}
                  disabled={!p.initialsComplete}
                  className="h-12 rounded bg-lime px-7 font-bold text-ink disabled:opacity-40"
                  style={{ boxShadow: "0 0 20px rgba(57,255,20,.5)" }}
                >
                  ↻ Reintentar
                </button>
                <button
                  type="button"
                  onClick={p.onSkipSave}
                  className="lm-btn-ghost h-12 rounded px-6 font-semibold"
                >
                  Salir sin guardar
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={p.onSave}
              disabled={!p.initialsComplete || p.saveStatus === "saving"}
              aria-busy={p.saveStatus === "saving"}
              className="h-12 rounded bg-lime px-7 font-bold text-ink disabled:opacity-40"
              style={{ boxShadow: "0 0 20px rgba(57,255,20,.5)" }}
            >
              {p.saveStatus === "saving" ? "Guardando…" : "Guardar récord"}
            </button>
          )}
        </div>
      );
    default:
      return null;
  }
}

function TouchControls({
  buttons,
  aLabel,
  onA,
  onPress,
  onHold,
}: {
  /** Botones visibles y cómo envían la entrada. */
  buttons: PadButtons;
  aLabel: string;
  onA?: () => void;
  /** Solo con motor: botones de pulsación (A solo si se mantiene; si no, usa `onA`). */
  onPress?: (input: EngineInput) => void;
  /** Solo con motor: botones mantenidos. */
  onHold?: (input: EngineInput, down: boolean) => void;
}) {
  const interactive = Boolean(onPress || onHold);
  const pad = `grid place-items-center border-[1.5px] border-cyan bg-line text-cyan active:bg-cyan active:text-ink${interactive ? " touch-none select-none" : ""}`;
  const aButton = `mb-6 grid size-[72px] place-items-center rounded-full bg-pink font-pixel text-2xl text-ink active:translate-y-[3px]${buttons.a === "hold" && onHold ? " touch-none select-none" : ""}`;
  const wire = (input: EngineInput) => {
    const mode = buttons[input];
    if (mode === "hold" && onHold)
      return {
        onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
          // El puntero táctil queda capturado por el botón: al soltar la captura,
          // deslizar el dedo fuera dispara pointerleave y detiene el movimiento.
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
          onHold(input, true);
        },
        onPointerUp: () => onHold(input, false),
        onPointerCancel: () => onHold(input, false),
        onPointerLeave: () => onHold(input, false),
      };
    if (mode === "press" && onPress) return { onClick: () => onPress(input) };
    return {};
  };
  return (
    <div className="flex items-center justify-between px-7 pt-6 pb-8 lg:hidden">
      <div className="grid grid-cols-[repeat(3,48px)] grid-rows-[repeat(3,48px)]">
        <span />
        {buttons.up ? (
          <button
            type="button"
            aria-label="Arriba"
            className={`${pad} rounded-t-md`}
            {...wire("up")}
          >
            ▲
          </button>
        ) : (
          <span />
        )}
        <span />
        {buttons.left ? (
          <button
            type="button"
            aria-label="Izquierda"
            className={`${pad} rounded-l-md`}
            {...wire("left")}
          >
            ◀
          </button>
        ) : (
          <span />
        )}
        <span className="bg-line" />
        {buttons.right ? (
          <button
            type="button"
            aria-label="Derecha"
            className={`${pad} rounded-r-md`}
            {...wire("right")}
          >
            ▶
          </button>
        ) : (
          <span />
        )}
        <span />
        {buttons.down ? (
          <button
            type="button"
            aria-label="Abajo"
            className={`${pad} rounded-b-md`}
            {...wire("down")}
          >
            ▼
          </button>
        ) : (
          <span />
        )}
        <span />
      </div>
      <div className="flex items-end gap-4">
        {buttons.b && (
          <button
            type="button"
            aria-label="B · escudo"
            className="grid size-[60px] place-items-center rounded-full border-2 border-cyan bg-line font-pixel text-xl text-cyan"
            style={{ boxShadow: "inset 0 -4px 0 rgba(0,0,0,.4)" }}
            {...wire("b")}
          >
            B
          </button>
        )}
        <button
          type="button"
          aria-label={aLabel}
          onClick={onA}
          {...(buttons.a === "hold" ? wire("a") : {})}
          className={aButton}
          style={{
            boxShadow:
              "0 0 22px rgba(255,46,136,.6),inset 0 -5px 0 rgba(0,0,0,.3)",
          }}
        >
          A
        </button>
      </div>
    </div>
  );
}

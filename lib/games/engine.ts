// Contrato común de los motores de juego ↔ pantalla de juego.
// Contrato: specs/008-game-skins/contracts/skins.md (v2.2 = v2.1 de 006 + aspectos).
// Solo tipos: sin imports ni efectos al importar.

/** Motores reales registrados en components/game/engines.ts. */
export type EngineKey =
  | "ladrillazo"
  | "bloques-bravos"
  | "la-culebrita"
  | "cometa-loca"
  | "salto-pixel";

/** Aspectos (skins) de cada motor; "clasico" es el de siempre y el de por defecto. */
export type SkinKey = "clasico" | "neon" | "retro";

/** Opciones comunes al crear un motor. */
export type EngineOptions = {
  /** Aspecto inicial; por defecto "clasico". */
  skin?: SkinKey;
};

/** Entradas con nombre que envía la cruceta táctil. */
export type EngineInput = "left" | "right" | "up" | "down" | "a" | "b";

/**
 * Fases de una partida. Comunes: idle, playing, won/lost. Ladrillazo añade
 * serving y levelComplete.
 */
export type EnginePhase =
  "idle" | "serving" | "playing" | "levelComplete" | "won" | "lost";

/** Marcadores de la partida; cada motor solo envía los que declara. */
export type EngineStats = {
  score: number;
  lives?: number;
  level?: number;
  lines?: number;
};

export type EngineEvents = {
  /** Progreso de carga de los recursos; `total` ≥ 1. */
  onProgress(loaded: number, total: number): void;
  /** Recursos listos; fase "idle". */
  onReady(): void;
  /** La hoja de sprites no cargó. Los sonidos nunca dan error. */
  onError(reason: "sprites"): void;
  onStats(stats: EngineStats): void;
  onPhase(phase: EnginePhase): void;
  /** Una vez por partida, al entrar en "won" o "lost". */
  onEnd(result: { score: number; won: boolean }): void;
};

export type EngineHandle = {
  /** idle → primera fase de juego, partida nueva. No hace nada antes de onReady. */
  start(): void;
  /** Cualquier fase → partida nueva; quita la pausa y las entradas mantenidas. */
  restart(): void;
  pause(): void;
  resume(): void;
  /** Pulsación de un botón; se ignora si el motor no lo usa o no está en juego. */
  press(input: EngineInput): void;
  /** Botón mantenido (inicio y fin) desde la cruceta táctil. */
  hold(input: EngineInput, down: boolean): void;
  setMuted(muted: boolean): void;
  /** Cambia la paleta activa; se ve desde el siguiente fotograma. No cambia el estado de la partida. */
  setSkin(skin: SkinKey): void;
  /** Tras onError: vuelve a cargar los recursos. Sin recursos, no hace nada. */
  retryAssets(): void;
  /** Para el bucle, quita todos los listeners y los sonidos. Idempotente. */
  destroy(): void;
};

// Aspectos de Bloques Bravos: todos los colores, marcas y brillos que dibuja el motor.
// Valores: specs/008-game-skins/palettes.md · Contrato: specs/008-game-skins/contracts/skins.md

import type { SkinKey } from "../engine";

/** Marca dentro de cada bloque; en retro distingue piezas que comparten color. */
export type Mark = "none" | "square" | "dot" | "band" | "hole";

/** Por índice de pieza 1–8 (I, O, T, S, Z, J, L, tuerca); el índice 0 (vacío) no se usa. */
type PerPiece<T> = [null, T, T, T, T, T, T, T, T];

export type Palette = {
  boardBg: string;
  sideBg: string;
  /** Rejilla, marco de la siguiente pieza y divisor. */
  grid: string;
  pieces: PerPiece<string>;
  marks: PerPiece<Mark>;
  /** Color de las marcas square, dot y band. */
  markColor: string;
  /** Franja de brillo arriba de cada bloque; null = sin brillo. */
  highlight: string | null;
  /** Rebaje de la marca "hole" (la tuerca). */
  nutRecess: string;
  ghost: { kind: "alpha"; alpha: number } | { kind: "outline"; color: string };
  /** Brillo (shadowBlur) de la pieza que cae y de la siguiente. */
  glowActive: number;
  /** Brillo de los bloques ya fijados. */
  glowLocked: number;
};

const clasico: Palette = {
  boardBg: "#0B0B1A", // ink
  sideBg: "#06060F", // deep
  grid: "#2A2347", // line
  pieces: [
    null,
    "#00E5FF", // I · cyan
    "#FFD60A", // O · gold
    "#FF2E88", // T · pink
    "#39FF14", // S · lime
    "#FF3B3B", // Z · danger
    "#4D7CFF", // J
    "#FF9F1C", // L
    "#A59FC7", // tuerca · muted
  ],
  marks: [null, "none", "none", "none", "none", "none", "none", "none", "hole"],
  markColor: "#0B0B1A",
  highlight: "rgba(255,255,255,0.12)",
  nutRecess: "rgba(0,0,0,0.25)",
  ghost: { kind: "alpha", alpha: 0.2 },
  glowActive: 0,
  glowLocked: 0,
};

const neon: Palette = {
  boardBg: "#05050D",
  sideBg: "#020208",
  grid: "#3A2F6B",
  pieces: [
    null,
    "#2EF6FF",
    "#FFE433",
    "#FF3A9D",
    "#66FF33",
    "#FF4D4D",
    "#6B95FF",
    "#FFAA2E",
    "#C3B8FF",
  ],
  marks: [null, "none", "none", "none", "none", "none", "none", "none", "hole"],
  markColor: "#05050D",
  highlight: "rgba(255,255,255,0.2)",
  nutRecess: "rgba(0,0,0,0.35)",
  ghost: { kind: "alpha", alpha: 0.2 },
  glowActive: 10,
  glowLocked: 0,
};

// Portátil de 4 verdes: #0F380F · #306230 · #8BAC0F · #9BBC0F (fondo claro).
const retro: Palette = {
  boardBg: "#9BBC0F",
  sideBg: "#8BAC0F",
  grid: "#306230",
  pieces: [
    null,
    "#0F380F", // I
    "#306230", // O
    "#0F380F", // T
    "#306230", // S
    "#0F380F", // Z
    "#306230", // J
    "#0F380F", // L
    "#306230", // tuerca
  ],
  marks: [
    null,
    "none",
    "none",
    "square",
    "square",
    "dot",
    "dot",
    "band",
    "hole",
  ],
  markColor: "#9BBC0F",
  highlight: null,
  nutRecess: "#9BBC0F",
  ghost: { kind: "outline", color: "#306230" },
  glowActive: 0,
  glowLocked: 0,
};

export const SKINS: Record<SkinKey, Palette> = { clasico, neon, retro };

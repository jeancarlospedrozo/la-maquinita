// Aspectos de Ladrillazo: fondo, tratamiento de la hoja de sprites y brillos.
// Los sprites (Petraheim) se recolorean una sola vez por aspecto; no hay recursos nuevos.
// Valores: specs/008-game-skins/palettes.md · Contrato: specs/008-game-skins/contracts/skins.md

import type { SkinKey } from "../engine";
import type { BlockColor } from "./levels";

type Glow = { blur: number; color: string };

/** Cómo se deriva la hoja de sprites de la original. */
export type SheetTreatment =
  | { kind: "original" }
  /**
   * Saturación y luminosidad multiplicadas en cada píxel opaco; después, cada fila de ladrillos
   * (y sus explosiones) se tiñe hacia su color conservando el sombreado.
   */
  | {
      kind: "boost";
      sat: number;
      light: number;
      tints: Record<BlockColor, string>;
    }
  /**
   * Cada píxel opaco pasa al tono de su luminancia (de oscuro a claro). Ningún tono es el del
   * fondo, para que los contornos sigan viéndose.
   */
  | { kind: "quantize"; shades: [string, string, string, string] };

export type Palette = {
  bg: string;
  sheet: SheetTreatment;
  /** Brillo por fila de ladrillos (y sus explosiones); claves según levels.ts. */
  rowGlow: Record<BlockColor, Glow>;
  paddleGlow: Glow;
  ballGlow: Glow;
};

const NONE: Glow = { blur: 0, color: "transparent" };

const noRowGlow: Record<BlockColor, Glow> = {
  red: NONE,
  hotpink: NONE,
  yellow: NONE,
  cyan: NONE,
  green: NONE,
  magenta: NONE,
};

const clasico: Palette = {
  // Antes era el negro del lienzo (bg-black); ahora lo pinta el motor con el mismo valor.
  bg: "#000000",
  sheet: { kind: "original" },
  rowGlow: noRowGlow,
  paddleGlow: NONE,
  ballGlow: NONE,
};

// Las claves de color no coinciden con el dibujo (ver sprites.ts): hotpink es naranja, cyan es
// verde azulado, green es azul y magenta es morado.
const neon: Palette = {
  bg: "#05050D",
  sheet: {
    kind: "boost",
    sat: 1.25,
    light: 1.1,
    tints: {
      red: "#FF4D4D",
      hotpink: "#FFAA2E",
      yellow: "#FFE433",
      cyan: "#2EF6FF",
      green: "#6B95FF",
      magenta: "#C77DFF",
    },
  },
  rowGlow: {
    red: { blur: 6, color: "#FF4D4D" },
    hotpink: { blur: 6, color: "#FFAA2E" },
    yellow: { blur: 6, color: "#FFE433" },
    cyan: { blur: 6, color: "#2EF6FF" },
    green: { blur: 6, color: "#6B95FF" },
    magenta: { blur: 6, color: "#C77DFF" },
  },
  paddleGlow: { blur: 14, color: "#2EF6FF" },
  ballGlow: { blur: 12, color: "#FFFFFF" },
};

// Grises "Pocket": #101418 · #4A5560 · #8C99A6 · #E0E6EB.
const retro: Palette = {
  bg: "#101418",
  sheet: {
    kind: "quantize",
    // Contornos y sombras en el gris oscuro, cuerpos en el medio, brillos y plata en el claro.
    shades: ["#4A5560", "#8C99A6", "#8C99A6", "#E0E6EB"],
  },
  rowGlow: noRowGlow,
  paddleGlow: NONE,
  ballGlow: NONE,
};

export const SKINS: Record<SkinKey, Palette> = { clasico, neon, retro };

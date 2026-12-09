// Aspectos de La Culebrita: todos los colores y brillos que dibuja el motor.
// Valores: specs/008-game-skins/palettes.md · Contrato: specs/008-game-skins/contracts/skins.md

import type { SkinKey } from "../engine";

export type Palette = {
  bg: string;
  grid: string;
  body: string;
  head: string;
  fruit: string;
  leaf: string;
  /** Capa sobre los píxeles de sombra de la fruta. */
  fruitShade: string;
  golden: string;
  /** Marco de 1 px alrededor de la casilla de la fruta dorada; null = sin marco. */
  goldenFrame: string | null;
  /** Ojos, brillo de la fruta y destello en cruz. */
  white: string;
  pupil: string;
  /** Brillo a lo largo del cuerpo; null = sin brillo. */
  highlight: string | null;
  /** Opacidad del halo bajo la fruta; 0 = sin halo. */
  haloAlpha: number;
  /** Cuerpo y cabeza en el destello de victoria. */
  winFlash: string;
  /** Cabeza en el destello de derrota. */
  loseHead: string;
  /** Desenfoque del brillo (shadowBlur) por elemento; 0 = sin brillo. */
  glow: {
    head: number;
    body: number;
    /** Cuerpo durante el destello de victoria. */
    winFlash: number;
    fruit: number;
    golden: number;
  };
};

const clasico: Palette = {
  bg: "#0B0B1A",
  grid: "#2A2347",
  body: "#39FF14",
  head: "#39FF14",
  fruit: "#FF2E88",
  leaf: "#39FF14",
  fruitShade: "rgba(0,0,0,0.3)",
  golden: "#FFD60A",
  goldenFrame: null,
  white: "#FFFFFF",
  pupil: "#0B0B1A",
  highlight: "rgba(255,255,255,0.12)",
  haloAlpha: 0.35,
  winFlash: "#FFD60A",
  loseHead: "#FF3B3B",
  glow: { head: 12, body: 0, winFlash: 0, fruit: 12, golden: 18 },
};

const neon: Palette = {
  bg: "#05050D",
  grid: "#3A2F6B",
  body: "#66FF33",
  head: "#66FF33",
  fruit: "#FF3A9D",
  leaf: "#66FF33",
  fruitShade: "rgba(0,0,0,0.3)",
  golden: "#FFE433",
  goldenFrame: null,
  white: "#FFFFFF",
  pupil: "#05050D",
  highlight: "rgba(255,255,255,0.2)",
  haloAlpha: 0.45,
  winFlash: "#FFE433",
  loseHead: "#FF4D4D",
  glow: { head: 18, body: 6, winFlash: 18, fruit: 18, golden: 24 },
};

// Fósforo verde: #031A09 · #0B3D18 · #1E9E3E · #66FF7A · #D4FFD9.
const retro: Palette = {
  bg: "#031A09",
  grid: "#0B3D18",
  body: "#1E9E3E",
  head: "#66FF7A",
  fruit: "#D4FFD9",
  leaf: "#66FF7A",
  fruitShade: "#1E9E3E",
  golden: "#D4FFD9",
  goldenFrame: "#D4FFD9",
  white: "#D4FFD9",
  pupil: "#031A09",
  highlight: null,
  haloAlpha: 0,
  winFlash: "#D4FFD9",
  loseHead: "#031A09",
  glow: { head: 0, body: 0, winFlash: 0, fruit: 0, golden: 0 },
};

export const SKINS: Record<SkinKey, Palette> = { clasico, neon, retro };

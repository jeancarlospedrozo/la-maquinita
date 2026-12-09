// Aspectos de Cometa Loca: todos los colores, opacidades y brillos que dibuja el motor.
// Valores: specs/008-game-skins/palettes.md · Contrato: specs/008-game-skins/contracts/skins.md

import type { SkinKey } from "../engine";

type Layer = { color: string; alpha: number };

export type Palette = {
  bg: string;
  /** Una capa por velocidad de estrellas (lenta → rápida). */
  stars: [Layer, Layer, Layer];
  ship: string;
  flame: string;
  /** Dos colores de asteroide, elegidos al azar al aparecer (no significan nada en el juego). */
  asteroids: [string, string];
  /** 0 = sin relleno. */
  asteroidFillAlpha: number;
  crackAlpha: number;
  scrap: string;
  scrapHole: string;
  shot: string;
  shield: string;
  /** 0 = sin relleno. */
  shieldFillAlpha: number;
  multOn: string;
  gaugeOn: string;
  /** Puntos del multiplicador y segmentos de la carga apagados. */
  off: string;
  /** Estallido al perder. */
  burst: string;
  /** Nave al perder con movimiento reducido (sin estallido). */
  burstStill: string;
  /** Destello de victoria: alterna entre los dos (fijo en el primero con movimiento reducido). */
  winFlash: [string, string];
  /** Desenfoque del brillo (shadowBlur) por elemento; 0 = sin brillo. */
  glow: {
    ship: number;
    flame: number;
    asteroid: number;
    scrap: number;
    shot: number;
    shield: number;
    multOn: number;
    gaugeFull: number;
    burst: number;
  };
};

const clasico: Palette = {
  bg: "#0B0B1A",
  stars: [
    { color: "#FFFFFF", alpha: 0.25 },
    { color: "#FFFFFF", alpha: 0.45 },
    { color: "#FFFFFF", alpha: 0.8 },
  ],
  ship: "#FF2E88",
  flame: "#00E5FF",
  asteroids: ["#00E5FF", "#A59FC7"],
  asteroidFillAlpha: 0.18,
  crackAlpha: 0.8,
  scrap: "#FFD60A",
  scrapHole: "#0B0B1A",
  shot: "#39FF14",
  shield: "#00E5FF",
  shieldFillAlpha: 0.12,
  multOn: "#FFD60A",
  gaugeOn: "#00E5FF",
  off: "#2A2347",
  burst: "#FF3B3B",
  burstStill: "#FF3B3B",
  winFlash: ["#FFD60A", "#FF2E88"],
  glow: {
    ship: 16,
    flame: 0,
    asteroid: 12,
    scrap: 10,
    shot: 8,
    shield: 18,
    multOn: 8,
    gaugeFull: 10,
    burst: 14,
  },
};

const neon: Palette = {
  bg: "#05050D",
  stars: [
    { color: "#FFFFFF", alpha: 0.35 },
    { color: "#FFFFFF", alpha: 0.6 },
    { color: "#FFFFFF", alpha: 1 },
  ],
  ship: "#FF3A9D",
  flame: "#2EF6FF",
  asteroids: ["#2EF6FF", "#C3B8FF"],
  asteroidFillAlpha: 0.25,
  crackAlpha: 0.9,
  scrap: "#FFE433",
  scrapHole: "#05050D",
  shot: "#66FF33",
  shield: "#2EF6FF",
  shieldFillAlpha: 0.18,
  multOn: "#FFE433",
  gaugeOn: "#2EF6FF",
  off: "#3A2F6B",
  burst: "#FF4D4D",
  burstStill: "#FF4D4D",
  winFlash: ["#FFE433", "#FF3A9D"],
  glow: {
    ship: 22,
    flame: 10,
    asteroid: 16,
    scrap: 14,
    shot: 12,
    shield: 24,
    multOn: 10,
    gaugeFull: 14,
    burst: 20,
  },
};

// Fósforo ámbar: #120A00 · #4A2E00 · #A86B00 · #FFB000 · #FFE0A0.
const retro: Palette = {
  bg: "#120A00",
  stars: [
    { color: "#4A2E00", alpha: 1 },
    { color: "#4A2E00", alpha: 1 },
    { color: "#A86B00", alpha: 1 },
  ],
  ship: "#FFE0A0",
  flame: "#FFB000",
  asteroids: ["#A86B00", "#A86B00"],
  asteroidFillAlpha: 0,
  crackAlpha: 1,
  scrap: "#FFB000",
  scrapHole: "#120A00",
  shot: "#FFB000",
  shield: "#FFB000",
  shieldFillAlpha: 0,
  multOn: "#FFB000",
  gaugeOn: "#FFE0A0",
  off: "#4A2E00",
  burst: "#FFE0A0",
  burstStill: "#A86B00",
  winFlash: ["#FFB000", "#FFE0A0"],
  glow: {
    ship: 0,
    flame: 0,
    asteroid: 0,
    scrap: 0,
    shot: 0,
    shield: 0,
    multOn: 0,
    gaugeFull: 0,
    burst: 0,
  },
};

export const SKINS: Record<SkinKey, Palette> = { clasico, neon, retro };

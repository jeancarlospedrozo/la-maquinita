// Aspectos de Salto Pixel: todos los colores, opacidades y brillos que dibuja el motor.
// Valores: specs/009-salto-pixel-integration/data-model.md §4 · Contrato:
// specs/008-game-skins/contracts/skins.md

import type { SkinKey } from "../engine";

type Layer = { color: string; alpha: number };

export type Palette = {
  bg: string;
  /** Puntos de fondo, una capa por velocidad de paralaje (lenta → rápida). */
  dots: [Layer, Layer, Layer];
  pixel: string;
  eye: string;
  pupil: string;
  /** Plataforma normal (y la de salida). */
  platform: string;
  moving: string;
  /** Flechas de los extremos de las móviles. */
  movingMark: string;
  fragile: string;
  /** Muescas de las frágiles. */
  crack: string;
  spring: string;
  coil: string;
  /** Contorno de la plataforma de rescate. */
  rescue: string;
  rescueDashed: boolean;
  /** Opacidad del rescate con movimiento reducido (en lugar de parpadear). */
  rescueReducedAlpha: number;
  coin: string;
  coinShine: string;
  /** Línea discontinua entre tramos. */
  border: string;
  monitor: string;
  screenOff: string;
  screenOn: string;
  /** Pixel al perder. */
  loss: string;
  /** Ojos en X al perder. */
  lossEye: string;
  /** Desenfoque del brillo (shadowBlur) por elemento; 0 = sin brillo. */
  glow: {
    pixel: number;
    platform: number;
    moving: number;
    fragile: number;
    coil: number;
    rescue: number;
    coin: number;
    monitor: number;
    screenOn: number;
    loss: number;
  };
};

const clasico: Palette = {
  bg: "#0B0B1A",
  dots: [
    { color: "#2A2347", alpha: 0.5 },
    { color: "#2A2347", alpha: 0.7 },
    { color: "#2A2347", alpha: 1 },
  ],
  pixel: "#FF2E88",
  eye: "#FFFFFF",
  pupil: "#0B0B1A",
  platform: "#00E5FF",
  moving: "#39FF14",
  movingMark: "#0B0B1A",
  fragile: "#A59FC7",
  crack: "#0B0B1A",
  spring: "#00E5FF",
  coil: "#FFD60A",
  rescue: "#F2F0FF",
  rescueDashed: false,
  rescueReducedAlpha: 0.5,
  coin: "#FFD60A",
  coinShine: "#FFFFFF",
  border: "#2A2347",
  monitor: "#A59FC7",
  screenOff: "#06060F",
  screenOn: "#00E5FF",
  loss: "#FF3B3B",
  lossEye: "#FFFFFF",
  glow: {
    pixel: 12,
    platform: 6,
    moving: 6,
    fragile: 0,
    coil: 6,
    rescue: 0,
    coin: 8,
    monitor: 0,
    screenOn: 16,
    loss: 10,
  },
};

const neon: Palette = {
  bg: "#05050D",
  dots: [
    { color: "#3A2F6B", alpha: 0.6 },
    { color: "#3A2F6B", alpha: 0.8 },
    { color: "#3A2F6B", alpha: 1 },
  ],
  pixel: "#FF3A9D",
  eye: "#FFFFFF",
  pupil: "#05050D",
  platform: "#2EF6FF",
  moving: "#66FF33",
  movingMark: "#05050D",
  fragile: "#C3B8FF",
  crack: "#05050D",
  spring: "#2EF6FF",
  coil: "#FFE433",
  rescue: "#FFFFFF",
  rescueDashed: false,
  rescueReducedAlpha: 0.5,
  coin: "#FFE433",
  coinShine: "#FFFFFF",
  border: "#3A2F6B",
  monitor: "#C3B8FF",
  screenOff: "#020208",
  screenOn: "#2EF6FF",
  loss: "#FF4D4D",
  lossEye: "#FFFFFF",
  glow: {
    pixel: 18,
    platform: 12,
    moving: 12,
    fragile: 6,
    coil: 10,
    rescue: 10,
    coin: 14,
    monitor: 8,
    screenOn: 24,
    loss: 16,
  },
};

// Monitor CGA de cuatro colores: #000000 · #55FFFF · #FF55FF · #FFFFFF.
const retro: Palette = {
  bg: "#000000",
  dots: [
    { color: "#55FFFF", alpha: 1 },
    { color: "#55FFFF", alpha: 1 },
    { color: "#55FFFF", alpha: 1 },
  ],
  pixel: "#FF55FF",
  eye: "#FFFFFF",
  pupil: "#000000",
  platform: "#55FFFF",
  moving: "#55FFFF",
  movingMark: "#000000",
  fragile: "#FFFFFF",
  crack: "#000000",
  spring: "#55FFFF",
  coil: "#FF55FF",
  rescue: "#FFFFFF",
  rescueDashed: true,
  rescueReducedAlpha: 1,
  coin: "#FFFFFF",
  coinShine: "#000000",
  border: "#FF55FF",
  monitor: "#FFFFFF",
  screenOff: "#000000",
  screenOn: "#55FFFF",
  loss: "#FF55FF",
  lossEye: "#FFFFFF",
  glow: {
    pixel: 0,
    platform: 0,
    moving: 0,
    fragile: 0,
    coil: 0,
    rescue: 0,
    coin: 0,
    monitor: 0,
    screenOn: 0,
    loss: 0,
  },
};

export const SKINS: Record<SkinKey, Palette> = { clasico, neon, retro };

// Reglas de Salto Pixel: constantes y funciones puras, sin efectos al importar.
// Diseño: specs/009-salto-pixel-integration/research.md (R2–R7) y data-model.md §3.
//
// Cota del leaderboard (data-model.md §1): 11.250 = plataformas 5 × 40 × 10 (2.000) + monedas
// 5 × 10 × 50 (2.500) + bonus de tramo 250 × (1+…+5) (3.750) + 3 vidas × 1.000 (3.000). Las
// plataformas de salida y de rescate no puntúan. Paso 10: todos los incrementos son múltiplos de 10.
//
// Coordenadas: `h` es la altitud (crece hacia arriba, 0 = suelo); `x` va de 0 a 450.

export const CANVAS_WIDTH = 450;
export const CANVAS_HEIGHT = 600;

export const SIM_STEP_MS = 1000 / 120;
export const MAX_DELTA = 100;

// Física (px y segundos).
export const GRAVITY = 1500;
/** Rebote normal: cumbre ≈ 150 px. */
export const V_JUMP = 670;
/** Resorte: cumbre ≈ 300 px. */
export const V_SPRING = 950;
export const MAX_FALL = 900;
export const MOVE_SPEED = 300;

// Tamaños.
export const PIXEL_SIZE = 24;
export const PLATFORM_H = 12;
export const platformWidth = (stage: number) => 76 - 4 * stage;
export const START_PLATFORM = { w: 160, top: 60 };
export const RESCUE_W = 120;
/** Altura de la plataforma de rescate sobre el borde inferior de la vista. */
export const RESCUE_OFFSET = 70;
export const RESCUE_MS = 2000;
export const BLINK_PERIOD_MS = 250;
export const COIN_R = 8;
export const COIN_PICKUP = 20;
export const COIN_RISE: [number, number] = [50, 110];
/** Pantalla meta: su borde inferior queda `above` px por encima de la plataforma 40 del tramo 5. */
export const GOAL = { w: 128, h: 88, above: 90 };
/** Línea de fin de tramo sobre su plataforma 40. */
export const BORDER_ABOVE = 60;
/** Primer escalón del tramo siguiente sobre la línea de fin de tramo. */
export const NEXT_STAGE_RISE: [number, number] = [10, 40];
/** La cámara sigue al pixel cuando su borde superior sube por encima de esta distancia al borde inferior de la vista (40 % desde arriba). */
export const FOLLOW_LINE = 360;
export const CULL_MARGIN = 40;
export const SQUASH_MS = 80;

export const START_LIVES = 3;
export const ENDING_MS = 1000;
export const STAGES = 5;
export const PLATFORMS_PER_STAGE = 40;
export const COINS_PER_STAGE = 10;

// Puntuación.
export const PLATFORM_POINTS = 10;
export const COIN_POINTS = 50;
export const stageBonus = (stage: number) => 250 * stage;
export const LIFE_BONUS = 1000;
/** Suma de todo lo que puntúa: 11.250 (debe coincidir con leaderboard_games). */
export const MAX_SCORE =
  STAGES * PLATFORMS_PER_STAGE * PLATFORM_POINTS +
  STAGES * COINS_PER_STAGE * COIN_POINTS +
  [1, 2, 3, 4, 5].reduce((sum, n) => sum + stageBonus(n), 0) +
  START_LIVES * LIFE_BONUS;

export type StageParams = {
  normal: number;
  spring: number;
  fragile: number;
  moving: number;
  gap: [number, number];
  /** Velocidad de las plataformas móviles (px/s). */
  movingSpeed: number;
  /** Subida automática de la vista (px/s). */
  autoRise: number;
};

/** Tabla por tramo (data-model.md §3); índice = tramo − 1. */
export const STAGE_PARAMS: StageParams[] = [
  {
    normal: 37,
    spring: 3,
    fragile: 0,
    moving: 0,
    gap: [40, 90],
    movingSpeed: 0,
    autoRise: 0,
  },
  {
    normal: 29,
    spring: 3,
    fragile: 4,
    moving: 4,
    gap: [45, 100],
    movingSpeed: 50,
    autoRise: 0,
  },
  {
    normal: 23,
    spring: 3,
    fragile: 7,
    moving: 7,
    gap: [50, 110],
    movingSpeed: 60,
    autoRise: 0,
  },
  {
    normal: 18,
    spring: 2,
    fragile: 10,
    moving: 10,
    gap: [55, 115],
    movingSpeed: 70,
    autoRise: 40,
  },
  {
    normal: 14,
    spring: 2,
    fragile: 12,
    moving: 12,
    gap: [60, 120],
    movingSpeed: 80,
    autoRise: 60,
  },
];

export type PlatformKind =
  "normal" | "spring" | "fragile" | "moving" | "start" | "rescue";

export type Platform = {
  kind: PlatformKind;
  /** Borde izquierdo. */
  x: number;
  /** Altitud de la superficie. */
  top: number;
  w: number;
  /** Velocidad horizontal (solo las móviles). */
  vx: number;
  /** Tramo 1–5; 0 para salida y rescate. */
  stage: number;
  scored: boolean;
};

export type Coin = { x: number; h: number; stage: number };

export type Stage = { platforms: Platform[]; coins: Coin[]; top: number };

const uniform = (random: () => number, min: number, max: number) =>
  min + random() * (max - min);

function shuffle<T>(items: T[], random: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
}

const hasFragilePair = (kinds: PlatformKind[]) =>
  kinds.some((k, i) => k === "fragile" && kinds[i + 1] === "fragile");

/** Tipos de las plataformas 2–39 barajados, sin dos frágiles seguidas. */
function middleKinds(p: StageParams, random: () => number): PlatformKind[] {
  const kinds: PlatformKind[] = [
    ...Array<PlatformKind>(p.normal - 2).fill("normal"),
    ...Array<PlatformKind>(p.spring).fill("spring"),
    ...Array<PlatformKind>(p.fragile).fill("fragile"),
    ...Array<PlatformKind>(p.moving).fill("moving"),
  ];
  for (let tries = 0; tries < 20; tries++) {
    shuffle(kinds, random);
    if (!hasFragilePair(kinds)) return kinds;
  }
  // Último recurso: cambiar cada frágil repetida por la no frágil más cercana que no cree otra pareja.
  for (let i = 1; i < kinds.length; i++) {
    if (kinds[i] !== "fragile" || kinds[i - 1] !== "fragile") continue;
    for (let d = 1; d < kinds.length; d++) {
      const j = [i + d, i - d].find(
        (c) =>
          c >= 0 &&
          c < kinds.length &&
          kinds[c] !== "fragile" &&
          kinds[c - 1] !== "fragile" &&
          kinds[c + 1] !== "fragile",
      );
      if (j === undefined) continue;
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
      break;
    }
  }
  return kinds;
}

/**
 * Genera el tramo `stage` (1–5) por encima de la altitud `base` (superficie de la plataforma de
 * salida en el tramo 1; línea de fin del tramo anterior en los demás). Recuentos fijos, posiciones
 * al azar; la separación entre plataformas seguidas nunca supera 120 px (< 150 de un rebote).
 */
export function buildStage(
  stage: number,
  base: number,
  random: () => number,
): Stage {
  const p = STAGE_PARAMS[stage - 1];
  const w = platformWidth(stage);
  const kinds: PlatformKind[] = ["normal", ...middleKinds(p, random), "normal"];
  const platforms: Platform[] = [];
  let top =
    stage === 1
      ? base + uniform(random, p.gap[0], p.gap[1])
      : base + uniform(random, NEXT_STAGE_RISE[0], NEXT_STAGE_RISE[1]);
  for (const kind of kinds) {
    if (platforms.length > 0) top += uniform(random, p.gap[0], p.gap[1]);
    platforms.push({
      kind,
      x: uniform(random, 0, CANVAS_WIDTH - w),
      top,
      w,
      vx: kind === "moving" ? p.movingSpeed * (random() < 0.5 ? -1 : 1) : 0,
      stage,
      scored: false,
    });
  }

  // Monedas sobre plataformas fijas distintas (nunca móviles ni la 40), dentro de un rebote normal.
  const hosts = platforms.slice(0, -1).filter((pl) => pl.kind !== "moving");
  shuffle(hosts, random);
  const coins: Coin[] = hosts.slice(0, COINS_PER_STAGE).map((pl) => ({
    x: pl.x + pl.w / 2,
    h: pl.top + uniform(random, COIN_RISE[0], COIN_RISE[1]),
    stage,
  }));

  return {
    platforms,
    coins,
    top: platforms[platforms.length - 1].top + BORDER_ABOVE,
  };
}

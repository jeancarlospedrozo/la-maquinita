// Reglas de Cometa Loca: constantes y funciones puras, sin React y sin efectos al importar.
// Diseño original (specs/007-cometa-loca-integration): los asteroides caen en vertical y nunca se
// parten, no hay vuelta de pantalla y la nave no gira.
//
// max_score 17.550 es una cota superior estricta (no alcanzable): las cantidades por ola son fijas
// y la partida acaba tras la ola 6.
//   asteroides: Σ(9 + 3n) = 117, 39 por tamaño → 39 × (10 + 20 + 30) × 5 = 11.700
//   chatarra:   Σ(4 + n)  = 45                  → 45 × 10 × 5          =  2.250
//   olas:       100 × (1 + … + 6)                                       =  2.100
//   vidas:      3 × 500 al ganar                                        =  1.500
// Todos los incrementos son múltiplos de 10 → score_step 10.

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

/** Paso fijo de simulación (120 Hz): un disparo avanza 6 px y no atraviesa asteroides. */
export const SIM_STEP_MS = 1000 / 120;
export const MAX_DELTA = 100;

// --- Nave ---
export const SHIP_START = { x: 400, y: 540 };
export const SHIP_SPEED = 360; // px/s
export const SHIP_RADIUS = 14;
export const SHIP_MIN_X = 18;
export const SHIP_MAX_X = 782;
export const SHIP_MIN_Y = 20;
export const SHIP_MAX_Y = 580;

// --- Disparos ---
export const SHOT_SPEED = 720; // px/s
export const SHOT_LENGTH = 16;
export const FIRE_INTERVAL_MS = 160;
export const MAX_SHOTS = 4;

// --- Asteroides ---
export type AsteroidSize = "s" | "m" | "l";
export const ASTEROID_SIZES: AsteroidSize[] = ["s", "m", "l"];
export const ASTEROID_RADIUS: Record<AsteroidSize, number> = {
  s: 16,
  m: 24,
  l: 34,
};
export const ASTEROID_HP: Record<AsteroidSize, number> = { s: 1, m: 2, l: 3 };
export const ASTEROID_POINTS: Record<AsteroidSize, number> = {
  s: 10,
  m: 20,
  l: 30,
};
/** La nave solo choca con el 80 % del radio del asteroide (más justo). */
export const SHIP_HIT_FACTOR = 0.8;

// --- Chatarra ---
export const SCRAP_POINTS = 10;
export const SCRAP_SIZE = 10;
export const SCRAP_PICKUP = 30;

// --- Escudo ---
export const GAUGE_MAX = 5;
export const SHIELD_MS = 2000;
export const SHIELD_RADIUS = 40;
export const SHIELD_FADE_MS = 500;

// --- Vidas y final ---
export const START_LIVES = 3;
export const RECOVERY_MS = 2000;
export const BLINK_PERIOD_MS = 200;
export const ENDING_MS = 1000;

// --- Olas ---
export const WAVES = 6;
export const WAVE_MS = 30000;
export const SPAWN_WINDOW_MS = 28000;
export const WIN_LIFE_BONUS = 500;

export const multiplier = (chain: number) =>
  Math.min(1 + Math.floor(chain / 2), 5);
export const asteroidCount = (wave: number) => 9 + 3 * wave;
export const scrapCount = (wave: number) => 4 + wave;
export const fallSpeed = (wave: number) => 120 + 30 * (wave - 1);
export const waveBonus = (wave: number) => 100 * wave;

export type SpawnEvent =
  | { at: number; kind: "asteroid"; size: AsteroidSize }
  | { at: number; kind: "scrap" };

/** Momentos de aparición repartidos en huecos iguales, al azar dentro del 80 % de cada hueco. */
function slotTimes(count: number, random: () => number) {
  const slot = SPAWN_WINDOW_MS / count;
  return Array.from(
    { length: count },
    (_, i) => i * slot + random() * slot * 0.8,
  );
}

/**
 * Calendario de la ola n: 9 + 3n asteroides (n + 3 de cada tamaño, barajados) y 4 + n piezas de
 * chatarra, todo dentro de los primeros 28 s. Ordenado por momento de aparición.
 */
export function buildWave(wave: number, random: () => number): SpawnEvent[] {
  const perSize = wave + 3;
  const sizes: AsteroidSize[] = ASTEROID_SIZES.flatMap((s) =>
    Array.from({ length: perSize }, () => s),
  );
  for (let i = sizes.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [sizes[i], sizes[j]] = [sizes[j], sizes[i]];
  }
  const events: SpawnEvent[] = [
    ...slotTimes(sizes.length, random).map((at, i): SpawnEvent => ({
      at,
      kind: "asteroid",
      size: sizes[i],
    })),
    ...slotTimes(scrapCount(wave), random).map((at): SpawnEvent => ({
      at,
      kind: "scrap",
    })),
  ];
  return events.sort((a, b) => a.at - b.at);
}

// --- Colores (reflejo de los tokens de app/globals.css) ---
export const INK = "#0B0B1A";
export const LINE = "#2A2347";
export const PINK = "#FF2E88";
export const CYAN = "#00E5FF";
export const VIOLET = "#A59FC7";
export const GOLD = "#FFD60A";
export const LIME = "#39FF14";
export const DANGER = "#FF3B3B";
export const WHITE = "#FFFFFF";

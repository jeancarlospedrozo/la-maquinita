// Reglas y constantes de La Culebrita (diseño original). Sin React ni efectos al importar.
// Spec: specs/006-la-culebrita-integration/spec.md · Investigación: research.md R1–R11
//
// Puntuación máxima exacta (data-model.md): 297 frutas como mucho (300 casillas − 3 iniciales).
// Niveles 1–9: 10 × 10 × (1 + … + 9) = 4.500; frutas 91–297 a nivel 10: 207 × 100 = 20.700;
// como mucho 29 frutas doradas × 50 = 1.450. Total 26.650, siempre múltiplo de 10.

export const COLS = 20;
export const ROWS = 15;
export const CELL = 40;
export const CELLS = COLS * ROWS;

/** Lienzo lógico 4:3; el CSS lo escala. */
export const CANVAS_WIDTH = COLS * CELL;
export const CANVAS_HEIGHT = ROWS * CELL;

export type Dir = "up" | "down" | "left" | "right";

export const DIR_VECTORS: Record<Dir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

export const OPPOSITE: Record<Dir, Dir> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

export const cellIndex = (x: number, y: number) => y * COLS + x;
export const cellX = (cell: number) => cell % COLS;
export const cellY = (cell: number) => Math.floor(cell / COLS);

/** La culebra empieza con 3 casillas en la fila central, cabeza en x = 5, mirando a la derecha. */
export const START_ROW = 7;
export const START_CELLS = [
  cellIndex(5, START_ROW),
  cellIndex(4, START_ROW),
  cellIndex(3, START_ROW),
];
export const START_DIR: Dir = "right";

export const MAX_LEVEL = 10;
export const FRUITS_PER_LEVEL = 10;

/** Nivel según las frutas normales comidas: 1 + ⌊comidas / 10⌋, como mucho 10. */
export const levelFor = (eaten: number) =>
  Math.min(MAX_LEVEL, 1 + Math.floor(eaten / FRUITS_PER_LEVEL));

/** Duración de un paso (ms): 160 en nivel 1, 10 menos por nivel, la mitad al acelerar. */
export const stepMsFor = (level: number, accelerating: boolean) =>
  (160 - 10 * (level - 1)) / (accelerating ? 2 : 1);

/** Puntos de una fruta normal, con el nivel de antes de comerla. */
export const fruitPoints = (level: number) => 10 * level;

export const GOLDEN_POINTS = 50;
/** Tiempo de juego que dura la fruta dorada. */
export const GOLDEN_MS = 5000;
/** Últimos ms en los que la fruta dorada parpadea (o se ve a media opacidad). */
export const GOLDEN_BLINK_MS = 1500;
/** Periodo del parpadeo: 125 ms visible, 125 ms oculto. */
export const BLINK_PERIOD_MS = 250;
/** Momento final tras chocar o ganar, antes de avisar al portal. */
export const ENDING_MS = 1000;
/** Paso máximo de tiempo por fotograma: un parón nunca se simula de golpe. */
export const MAX_DELTA = 100;
/** Giros que pueden esperar a la vez. */
export const MAX_TURNS = 2;

// Colores: en skins.ts, uno por aspecto (specs/008-game-skins).

/**
 * Fruta original en pixel art de 8×8 (una baya con hoja): `.` vacío, `b` cuerpo, `s` sombra,
 * `l` hoja, `w` brillo. Se dibuja a 5 px por píxel, centrada en su casilla de 40 px.
 */
export const FRUIT_BITMAP = [
  "....ll..",
  "...ll...",
  ".bbbbbb.",
  "bbwbbbbb",
  "bwbbbbbs",
  "bbbbbbss",
  ".bbbbss.",
  "..bbss..",
];
export const FRUIT_PIXEL = CELL / FRUIT_BITMAP.length;

// Constantes y reglas puras de Bloques Bravos, portadas de references/tetris/game.js.
// Sin efectos al importar.

export const COLS = 10;
export const ROWS = 20;
export const BLOCK = 30;

/** Tope del marcador (contador arcade de 6 cifras): los puntos que lo pasan se descartan. */
export const MAX_SCORE = 999999;

/** Puntos por 1, 2, 3 o 4 líneas a la vez, multiplicados por el nivel. */
export const LINE_SCORES = [0, 100, 300, 500, 800];

/** Desplazamientos laterales que se prueban al rotar contra una pared o bloques. */
export const KICKS = [0, -1, 1, -2, 2];

export type Shape = number[][];
export type Board = number[][];
export type Piece = { type: number; shape: Shape; x: number; y: number };

/** Colores por índice de pieza (1–8), a partir de los tokens del portal. */
export const COLORS: (string | null)[] = [
  null,
  "#00E5FF", // I · cyan
  "#FFD60A", // O · gold
  "#FF2E88", // T · pink
  "#39FF14", // S · lime
  "#FF3B3B", // Z · danger
  "#4D7CFF", // J
  "#FF9F1C", // L
  "#A59FC7", // tuerca · muted
];

/** Índice de la tuerca: anillo 3×3 con el centro vacío. */
export const NUT = 8;

export const PIECES: (Shape | null)[] = [
  null,
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ], // I
  [
    [2, 2],
    [2, 2],
  ], // O
  [
    [0, 3, 0],
    [3, 3, 3],
    [0, 0, 0],
  ], // T
  [
    [0, 4, 4],
    [4, 4, 0],
    [0, 0, 0],
  ], // S
  [
    [5, 5, 0],
    [0, 5, 5],
    [0, 0, 0],
  ], // Z
  [
    [6, 0, 0],
    [6, 6, 6],
    [0, 0, 0],
  ], // J
  [
    [0, 0, 7],
    [7, 7, 7],
    [0, 0, 0],
  ], // L
  [
    [8, 8, 8],
    [8, 0, 8],
    [8, 8, 8],
  ], // tuerca (hueco central)
];

export function createBoard(): Board {
  return Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));
}

/** Pieza al azar, las 8 con la misma probabilidad. Solo se llama durante la partida. */
export function randomPiece(): Piece {
  const type = Math.floor(Math.random() * (PIECES.length - 1)) + 1;
  const shape = PIECES[type]!.map((row) => [...row]);
  return {
    type,
    shape,
    x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
    y: 0,
  };
}

/** ¿La forma en (ox, oy) se sale del tablero o pisa un bloque fijado? */
export function collide(board: Board, shape: Shape, ox: number, oy: number) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

/** Rotación horaria: transpuesta + filas invertidas. */
export function rotateCW(shape: Shape): Shape {
  const rows = shape.length;
  const cols = shape[0].length;
  const result = Array.from({ length: cols }, () =>
    new Array<number>(rows).fill(0),
  );
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) result[c][rows - 1 - r] = shape[r][c];
  return result;
}

/** Milisegundos por fila según el nivel. */
export function dropIntervalFor(level: number) {
  return Math.max(100, 1000 - (level - 1) * 90);
}

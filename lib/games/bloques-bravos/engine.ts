// Motor de Bloques Bravos: lógica portada de references/tetris/game.js, sin React y sin efectos
// al importar. Se crea con createBloquesBravosEngine() dentro de un efecto y se libera con
// destroy(). No dibuja texto: pausa, fin de partida y marcadores son del portal.
// Contrato: specs/005-bloques-bravos-integration/contracts/engine.md

import type { EngineEvents, EngineHandle, EngineInput } from "../engine";
import {
  BLOCK,
  type Board,
  COLORS,
  COLS,
  collide,
  createBoard,
  dropIntervalFor,
  KICKS,
  LINE_SCORES,
  MAX_SCORE,
  NUT,
  type Piece,
  randomPiece,
  rotateCW,
  ROWS,
} from "./pieces";

/** Lienzo lógico 3:4: tablero de 300×600 y columna lateral de 150 con la siguiente pieza. */
export const CANVAS_WIDTH = 450;
export const CANVAS_HEIGHT = 600;

const BOARD_WIDTH = COLS * BLOCK;
const BOARD_HEIGHT = ROWS * BLOCK;
const PREVIEW = { x: 315, y: 15, size: 120 };

// Tokens del portal (app/globals.css).
const BOARD_BG = "#0B0B1A"; // ink
const SIDE_BG = "#06060F"; // deep
const GRID = "#2A2347"; // line

/** Paso máximo de tiempo por fotograma (ms): un parón nunca se simula de golpe. */
const MAX_DELTA = 100;
/** Repetición de ◀ ▶ mantenidos: primer paso al pulsar, luego espera y repite. */
const MOVE_DELAY = 170;
const MOVE_REPEAT = 50;
/** Repetición de ▼ mantenido (bajada suave). */
const DROP_REPEAT = 50;

const PREVENT_KEYS = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowDown",
  "ArrowUp",
  "Space",
];

type Phase = "idle" | "playing" | "lost";
type Stats = { score: number; lines: number; level: number };

export function createBloquesBravosEngine(
  canvas: HTMLCanvasElement,
  events: EngineEvents,
): EngineHandle {
  // Sin recursos que cargar: no necesita `options.assetBase`.
  const ctx = canvas.getContext("2d");

  // --- Estado de la partida ---
  let board: Board = createBoard();
  let current: Piece | null = null;
  let next: Piece = randomPiece();
  let score = 0;
  let lines = 0;
  let level = 1;
  let dropInterval = dropIntervalFor(1);
  let dropAccum = 0;
  let phase: Phase = "idle";
  let paused = false;
  let ended = false;
  let ready = false;
  let destroyed = false;
  let lastTime: number | null = null;
  let frame = 0;
  let lastStats: Stats | null = null;

  // --- Entrada ---
  /** Las teclas anteriores a este instante se ignoran (la que empieza la partida no juega). */
  let ignoreKeysBefore = 0;
  const held = { left: false, right: false, down: false };
  let moveTimer = 0;
  let dropTimer = 0;

  const isActive = () => phase === "playing" && !paused && !destroyed;

  function emitStats() {
    if (destroyed || ended) return;
    if (
      lastStats &&
      lastStats.score === score &&
      lastStats.lines === lines &&
      lastStats.level === level
    )
      return;
    lastStats = { score, lines, level };
    events.onStats({ ...lastStats });
  }

  function setPhase(nextPhase: Phase) {
    if (phase === nextPhase) return;
    phase = nextPhase;
    if (!destroyed) events.onPhase(nextPhase);
  }

  /** Suma puntos sin pasar del tope del marcador. */
  function addScore(points: number) {
    score = Math.min(MAX_SCORE, score + points);
  }

  function clearHolds() {
    held.left = false;
    held.right = false;
    held.down = false;
  }

  function newSession() {
    board = createBoard();
    score = 0;
    lines = 0;
    level = 1;
    dropInterval = dropIntervalFor(1);
    dropAccum = 0;
    ended = false;
    paused = false;
    lastStats = null;
    lastTime = null;
    clearHolds();
    ignoreKeysBefore = performance.now();
    spawn();
  }

  // --- Reglas (igual que el original) ---

  function move(dx: number) {
    if (current && !collide(board, current.shape, current.x + dx, current.y))
      current.x += dx;
  }

  function tryRotate() {
    if (!current) return;
    const rotated = rotateCW(current.shape);
    for (const kick of KICKS) {
      if (!collide(board, rotated, current.x + kick, current.y)) {
        current.shape = rotated;
        current.x += kick;
        return;
      }
    }
  }

  function merge(piece: Piece) {
    for (let r = 0; r < piece.shape.length; r++)
      for (let c = 0; c < piece.shape[r].length; c++)
        if (piece.shape[r][c])
          board[piece.y + r][piece.x + c] = piece.shape[r][c];
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((v) => v !== 0)) {
        board.splice(r, 1);
        board.unshift(new Array<number>(COLS).fill(0));
        cleared++;
        r++;
      }
    }
    if (cleared) {
      lines += cleared;
      // Puntos con el nivel de antes de subir.
      addScore((LINE_SCORES[cleared] ?? 0) * level);
      level = Math.floor(lines / 10) + 1;
      dropInterval = dropIntervalFor(level);
    }
  }

  function ghostY() {
    if (!current) return 0;
    let gy = current.y;
    while (!collide(board, current.shape, current.x, gy + 1)) gy++;
    return gy;
  }

  function hardDrop() {
    if (!current) return;
    const gy = ghostY();
    addScore((gy - current.y) * 2);
    current.y = gy;
    lockPiece();
  }

  function softDrop() {
    if (!current) return;
    if (!collide(board, current.shape, current.x, current.y + 1)) {
      current.y++;
      addScore(1);
    } else {
      lockPiece();
    }
  }

  function lockPiece() {
    if (!current) return;
    merge(current);
    clearLines();
    spawn();
  }

  function spawn() {
    current = next;
    next = randomPiece();
    if (collide(board, current.shape, current.x, current.y)) endGame();
  }

  function endGame() {
    clearHolds();
    emitStats();
    setPhase("lost");
    if (ended || destroyed) return;
    ended = true;
    events.onEnd({ score, won: false });
  }

  // --- Bucle ---

  function updateHolds(dt: number) {
    const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    if (dir !== 0) {
      moveTimer -= dt;
      while (moveTimer <= 0 && isActive()) {
        move(dir);
        moveTimer += MOVE_REPEAT;
      }
    }
    if (held.down) {
      dropTimer -= dt;
      while (dropTimer <= 0 && isActive()) {
        softDrop();
        dropTimer += DROP_REPEAT;
      }
    }
  }

  function update(dt: number) {
    updateHolds(dt);
    if (!isActive() || !current) return;
    dropAccum += dt;
    if (dropAccum >= dropInterval) {
      dropAccum = 0;
      if (!collide(board, current.shape, current.x, current.y + 1)) current.y++;
      else lockPiece();
    }
    emitStats();
  }

  function loop(time: number) {
    if (destroyed) return;
    if (!ready) {
      // Sin recursos que cargar: listo en el primer fotograma, cuando el portal ya tiene el handle.
      ready = true;
      events.onProgress(1, 1);
      events.onReady();
      if (destroyed) return;
    }
    const dt = lastTime === null ? 0 : Math.min(time - lastTime, MAX_DELTA);
    lastTime = time;
    if (isActive()) update(dt);
    draw();
    frame = requestAnimationFrame(loop);
  }

  // --- Dibujo (sin texto) ---

  function drawBlock(
    x: number,
    y: number,
    colorIndex: number,
    size: number,
    originX = 0,
    originY = 0,
    alpha = 1,
  ) {
    const color = COLORS[colorIndex];
    if (!ctx || !color) return;
    const px = originX + x * size;
    const py = originY + y * size;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(px + 1, py + 1, size - 2, 4);
    if (colorIndex === NUT) {
      // Tuerca: rebaje circular decorativo.
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.arc(px + size / 2, py + size / 2, size * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGrid() {
    if (!ctx) return;
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 0.5;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * BLOCK, 0);
      ctx.lineTo(c * BLOCK, BOARD_HEIGHT);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * BLOCK);
      ctx.lineTo(BOARD_WIDTH, r * BLOCK);
      ctx.stroke();
    }
  }

  function drawNext() {
    if (!ctx) return;
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.strokeRect(
      PREVIEW.x + 0.5,
      PREVIEW.y + 0.5,
      PREVIEW.size - 1,
      PREVIEW.size - 1,
    );
    const shape = next.shape;
    const offX = Math.floor((4 - shape[0].length) / 2);
    const offY = Math.floor((4 - shape.length) / 2);
    for (let r = 0; r < shape.length; r++)
      for (let c = 0; c < shape[r].length; c++)
        drawBlock(offX + c, offY + r, shape[r][c], BLOCK, PREVIEW.x, PREVIEW.y);
  }

  function draw() {
    if (!ctx) return;
    ctx.fillStyle = BOARD_BG;
    ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    ctx.fillStyle = SIDE_BG;
    ctx.fillRect(BOARD_WIDTH, 0, CANVAS_WIDTH - BOARD_WIDTH, CANVAS_HEIGHT);
    drawGrid();
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(BOARD_WIDTH + 0.5, 0);
    ctx.lineTo(BOARD_WIDTH + 0.5, CANVAS_HEIGHT);
    ctx.stroke();

    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) drawBlock(c, r, board[r][c], BLOCK);

    if (current) {
      const gy = ghostY();
      for (let r = 0; r < current.shape.length; r++)
        for (let c = 0; c < current.shape[r].length; c++) {
          const v = current.shape[r][c];
          drawBlock(current.x + c, gy + r, v, BLOCK, 0, 0, 0.2);
        }
      for (let r = 0; r < current.shape.length; r++)
        for (let c = 0; c < current.shape[r].length; c++)
          drawBlock(current.x + c, current.y + r, current.shape[r][c], BLOCK);
    }
    drawNext();
  }

  // --- Entrada: teclado y cruceta ---

  function onKeyDown(e: KeyboardEvent) {
    if (!isActive()) return;
    if (PREVENT_KEYS.includes(e.code)) e.preventDefault();
    if (e.timeStamp <= ignoreKeysBefore) return;
    switch (e.code) {
      case "ArrowLeft":
        move(-1);
        break;
      case "ArrowRight":
        move(1);
        break;
      case "ArrowDown":
        softDrop();
        break;
      case "ArrowUp":
      case "KeyX":
        if (!e.repeat) tryRotate();
        break;
      case "Space":
        if (!e.repeat) hardDrop();
        break;
      default:
        return;
    }
    emitStats();
  }

  function onBlur() {
    clearHolds();
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("blur", onBlur);
  frame = requestAnimationFrame(loop);

  return {
    start() {
      if (destroyed || !ready || phase !== "idle") return;
      newSession();
      setPhase("playing");
      emitStats();
    },
    restart() {
      if (destroyed || !ready) return;
      newSession();
      setPhase("playing");
      emitStats();
    },
    pause() {
      paused = true;
      clearHolds();
    },
    resume() {
      paused = false;
      // El tiempo en pausa nunca se simula.
      lastTime = null;
    },
    press(input: EngineInput) {
      if (!isActive()) return;
      if (input === "up") tryRotate();
      else if (input === "a") hardDrop();
      else return;
      emitStats();
    },
    hold(input: EngineInput, down: boolean) {
      if (input !== "left" && input !== "right" && input !== "down") return;
      if (!down) {
        held[input] = false;
        return;
      }
      if (!isActive()) return;
      held[input] = true;
      if (input === "down") {
        softDrop();
        dropTimer = DROP_REPEAT;
      } else {
        move(input === "left" ? -1 : 1);
        moveTimer = MOVE_DELAY;
      }
      emitStats();
    },
    setMuted() {
      // Juego silencioso.
    },
    retryAssets() {
      // Sin recursos que recargar.
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", onBlur);
    },
  };
}

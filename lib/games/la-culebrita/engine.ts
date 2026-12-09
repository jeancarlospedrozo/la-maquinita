// Motor de La Culebrita: juego original de serpiente, sin React y sin efectos al importar. Se crea
// con createLaCulebritaEngine() dentro de un efecto y se libera con destroy(). No dibuja texto:
// pausa, fin de partida y marcadores son del portal.
// Contrato: specs/008-game-skins/contracts/skins.md (v2.2)

import type {
  EngineEvents,
  EngineHandle,
  EngineInput,
  EngineOptions,
} from "../engine";
import {
  BLINK_PERIOD_MS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CELL,
  CELLS,
  cellIndex,
  cellX,
  cellY,
  COLS,
  type Dir,
  DIR_VECTORS,
  ENDING_MS,
  FRUIT_BITMAP,
  FRUIT_PIXEL,
  fruitPoints,
  FRUITS_PER_LEVEL,
  GOLDEN_BLINK_MS,
  GOLDEN_MS,
  GOLDEN_POINTS,
  levelFor,
  MAX_DELTA,
  MAX_TURNS,
  OPPOSITE,
  ROWS,
  START_CELLS,
  START_DIR,
  stepMsFor,
} from "./rules";
import { SKINS } from "./skins";

const PREVENT_KEYS = [
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
];

const KEY_DIRS: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

type Phase = "idle" | "playing" | "won" | "lost";
type Stats = { score: number; level: number };

export function createLaCulebritaEngine(
  canvas: HTMLCanvasElement,
  events: EngineEvents,
  options: EngineOptions = {},
): EngineHandle {
  // Sin recursos que cargar: no necesita `options.assetBase`.
  const ctx = canvas.getContext("2d");
  /** Paleta del aspecto activo; setSkin() la cambia. */
  let pal = SKINS[options.skin ?? "clasico"];
  const motion =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  // --- Estado de la partida ---
  let snake: number[] = [...START_CELLS];
  const occupied = new Uint8Array(CELLS);
  let dir: Dir = START_DIR;
  let turns: Dir[] = [];
  let fruit: number | null = null;
  let golden: { cell: number; left: number } | null = null;
  let eaten = 0;
  let score = 0;
  let level = 1;
  let accelerating = false;
  let accum = 0;
  let ending: { won: boolean; left: number } | null = null;
  let phase: Phase = "idle";
  let paused = false;
  let ended = false;
  let ready = false;
  let destroyed = false;
  let lastTime: number | null = null;
  let frame = 0;
  let lastStats: Stats | null = null;
  /** Las teclas anteriores a este instante se ignoran (la que empieza la partida no juega). */
  let ignoreKeysBefore = 0;

  const isActive = () =>
    phase === "playing" && !paused && !ending && !destroyed;

  function emitStats() {
    if (destroyed || ended) return;
    if (lastStats && lastStats.score === score && lastStats.level === level)
      return;
    lastStats = { score, level };
    events.onStats({ ...lastStats });
  }

  function setPhase(next: Phase) {
    if (phase === next) return;
    phase = next;
    if (!destroyed) events.onPhase(next);
  }

  /** Casilla libre al azar (ni culebra ni las excluidas), o null si no hay. */
  function randomFreeCell(exclude: (number | null)[]) {
    const free: number[] = [];
    for (let c = 0; c < CELLS; c++)
      if (!occupied[c] && !exclude.includes(c)) free.push(c);
    if (free.length === 0) return null;
    return free[Math.floor(Math.random() * free.length)];
  }

  function placeFruit() {
    fruit = randomFreeCell([golden?.cell ?? null]);
    if (fruit === null && golden) {
      // La dorada ocupa la única casilla libre: desaparece (sin puntos) y deja sitio a la normal.
      fruit = golden.cell;
      golden = null;
    }
  }

  function newSession() {
    snake = [...START_CELLS];
    occupied.fill(0);
    for (const c of snake) occupied[c] = 1;
    dir = START_DIR;
    turns = [];
    golden = null;
    eaten = 0;
    score = 0;
    level = 1;
    accelerating = false;
    accum = 0;
    ending = null;
    ended = false;
    paused = false;
    lastStats = null;
    lastTime = null;
    ignoreKeysBefore = performance.now();
    placeFruit();
  }

  // --- Reglas ---

  function queueTurn(next: Dir) {
    if (turns.length >= MAX_TURNS) return;
    const last = turns.length > 0 ? turns[turns.length - 1] : dir;
    if (next === last || next === OPPOSITE[last]) return;
    turns.push(next);
  }

  function startEnding(won: boolean) {
    ending = { won, left: ENDING_MS };
    turns = [];
    accelerating = false;
  }

  function step() {
    const turn = turns.shift();
    if (turn) dir = turn;
    const head = snake[0];
    const { dx, dy } = DIR_VECTORS[dir];
    const nx = cellX(head) + dx;
    const ny = cellY(head) + dy;
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
      startEnding(false);
      return;
    }
    const next = cellIndex(nx, ny);
    const grows = next === fruit;
    const tail = snake[snake.length - 1];
    // La casilla que deja la cola está libre en este paso, salvo si la culebra crece.
    if (occupied[next] && (grows || next !== tail)) {
      startEnding(false);
      return;
    }
    if (!grows) {
      snake.pop();
      occupied[tail] = 0;
    }
    snake.unshift(next);
    occupied[next] = 1;

    if (grows) {
      score += fruitPoints(level); // nivel de antes de comer
      eaten++;
      level = levelFor(eaten);
      if (snake.length === CELLS) {
        fruit = null;
        golden = null;
        startEnding(true);
        return;
      }
      placeFruit();
      if (eaten % FRUITS_PER_LEVEL === 0 && !golden) {
        const cell = randomFreeCell([fruit]);
        if (cell !== null) golden = { cell, left: GOLDEN_MS };
      }
    } else if (golden && next === golden.cell) {
      score += GOLDEN_POINTS;
      golden = null;
    }
  }

  function finish() {
    if (!ending) return;
    const { won } = ending;
    emitStats();
    setPhase(won ? "won" : "lost");
    if (ended || destroyed) return;
    ended = true;
    events.onEnd({ score, won });
  }

  // --- Bucle ---

  function update(dt: number) {
    if (ending) {
      ending.left -= dt;
      if (ending.left <= 0) finish();
      return;
    }
    if (golden) {
      golden.left -= dt;
      if (golden.left <= 0) golden = null;
    }
    accum += dt;
    let stepMs = stepMsFor(level, accelerating);
    while (accum >= stepMs && !ending) {
      accum -= stepMs;
      step();
      stepMs = stepMsFor(level, accelerating);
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
    if (phase === "playing" && !paused) update(dt);
    draw();
    frame = requestAnimationFrame(loop);
  }

  // --- Dibujo (sin texto) ---

  const reduced = () => motion?.matches ?? false;
  /** true en la mitad visible de cada periodo de parpadeo. */
  const blinkOn = (ms: number) =>
    Math.floor(ms / (BLINK_PERIOD_MS / 2)) % 2 === 0;

  function drawGrid() {
    if (!ctx) return;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      ctx.moveTo(c * CELL, 0);
      ctx.lineTo(c * CELL, CANVAS_HEIGHT);
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.moveTo(0, r * CELL);
      ctx.lineTo(CANVAS_WIDTH, r * CELL);
    }
    ctx.stroke();
  }

  function drawFruit(cell: number, color: string, glow: number) {
    if (!ctx) return;
    const ox = cellX(cell) * CELL;
    const oy = cellY(cell) * CELL;
    // Halo suave bajo la fruta.
    if (pal.haloAlpha > 0) {
      ctx.save();
      ctx.globalAlpha *= pal.haloAlpha;
      ctx.shadowColor = color;
      ctx.shadowBlur = glow;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(ox + CELL / 2, oy + CELL / 2 + 3, CELL * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let r = 0; r < FRUIT_BITMAP.length; r++) {
      const row = FRUIT_BITMAP[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === ".") continue;
        const px = ox + c * FRUIT_PIXEL;
        const py = oy + r * FRUIT_PIXEL;
        ctx.fillStyle = ch === "l" ? pal.leaf : ch === "w" ? pal.white : color;
        ctx.fillRect(px, py, FRUIT_PIXEL, FRUIT_PIXEL);
        if (ch === "s") {
          ctx.fillStyle = pal.fruitShade;
          ctx.fillRect(px, py, FRUIT_PIXEL, FRUIT_PIXEL);
        }
      }
    }
  }

  function drawGolden() {
    if (!ctx || !golden) return;
    let alpha = 1;
    if (golden.left < GOLDEN_BLINK_MS) {
      if (reduced()) alpha = 0.5;
      else if (!blinkOn(golden.left)) return;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    drawFruit(golden.cell, pal.golden, pal.glow.golden);
    if (pal.goldenFrame) {
      // Marco de 1 px: distingue la dorada de la normal cuando comparten color.
      ctx.strokeStyle = pal.goldenFrame;
      ctx.lineWidth = 1;
      ctx.strokeRect(
        cellX(golden.cell) * CELL + 0.5,
        cellY(golden.cell) * CELL + 0.5,
        CELL - 1,
        CELL - 1,
      );
    }
    // Destello blanco en forma de cruz.
    const sx = cellX(golden.cell) * CELL + CELL - 8;
    const sy = cellY(golden.cell) * CELL + 8;
    ctx.fillStyle = pal.white;
    ctx.fillRect(sx - 1, sy - 5, 2, 10);
    ctx.fillRect(sx - 5, sy - 1, 10, 2);
    ctx.restore();
  }

  function drawSnake() {
    if (!ctx) return;
    const elapsed = ending ? ENDING_MS - ending.left : 0;
    const flash = ending && (reduced() || blinkOn(elapsed));
    const bodyColor = ending?.won && flash ? pal.winFlash : pal.body;
    const headColor =
      ending && flash ? (ending.won ? pal.winFlash : pal.loseHead) : pal.head;

    // El cuerpo es un solo trazado relleno una vez, así su brillo (si lo hay) cuesta una sombra.
    const body = new Path2D();
    // Puentes entre segmentos (de centro a centro) para que el cuerpo sea un tubo.
    for (let i = 0; i < snake.length - 1; i++) {
      const ax = cellX(snake[i]);
      const ay = cellY(snake[i]);
      const bx = cellX(snake[i + 1]);
      const by = cellY(snake[i + 1]);
      const x = Math.min(ax, bx) * CELL + (ax === bx ? 3 : CELL / 2);
      const y = Math.min(ay, by) * CELL + (ay === by ? 3 : CELL / 2);
      const w = ax === bx ? CELL - 6 : CELL;
      const h = ay === by ? CELL - 6 : CELL;
      body.rect(x, y, w, h);
    }
    for (let i = snake.length - 1; i >= 1; i--) {
      const x = cellX(snake[i]) * CELL;
      const y = cellY(snake[i]) * CELL;
      body.roundRect(x + 3, y + 3, CELL - 6, CELL - 6, 9);
    }
    ctx.save();
    const bodyGlow = ending?.won && flash ? pal.glow.winFlash : pal.glow.body;
    if (bodyGlow > 0) {
      ctx.shadowColor = bodyColor;
      ctx.shadowBlur = bodyGlow;
    }
    ctx.fillStyle = bodyColor;
    ctx.fill(body);
    ctx.restore();
    // Brillo a lo largo del cuerpo.
    if (pal.highlight) {
      ctx.fillStyle = pal.highlight;
      for (let i = 1; i < snake.length; i++)
        ctx.fillRect(
          cellX(snake[i]) * CELL + 8,
          cellY(snake[i]) * CELL + 7,
          CELL - 16,
          4,
        );
    }

    // Cabeza, con halo y ojos hacia donde mira.
    const hx = cellX(snake[0]) * CELL;
    const hy = cellY(snake[0]) * CELL;
    ctx.save();
    ctx.shadowColor = headColor;
    ctx.shadowBlur = pal.glow.head;
    ctx.fillStyle = headColor;
    ctx.beginPath();
    ctx.roundRect(hx + 1, hy + 1, CELL - 2, CELL - 2, 11);
    ctx.fill();
    ctx.restore();
    const { dx, dy } = DIR_VECTORS[dir];
    const cx = hx + CELL / 2;
    const cy = hy + CELL / 2;
    for (const side of [-1, 1]) {
      const ex = cx + dx * 7 + -dy * side * 8;
      const ey = cy + dy * 7 + dx * side * 8;
      ctx.fillStyle = pal.white;
      ctx.beginPath();
      ctx.arc(ex, ey, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.pupil;
      ctx.beginPath();
      ctx.arc(ex + dx * 2, ey + dy * 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw() {
    if (!ctx) return;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawGrid();
    if (fruit !== null) drawFruit(fruit, pal.fruit, pal.glow.fruit);
    drawGolden();
    drawSnake();
  }

  // --- Entrada: teclado y cruceta ---

  function onKeyDown(e: KeyboardEvent) {
    if (!isActive()) return;
    if (PREVENT_KEYS.includes(e.code)) e.preventDefault();
    if (e.timeStamp <= ignoreKeysBefore) return;
    if (e.code === "Space") {
      accelerating = true;
      return;
    }
    const next = KEY_DIRS[e.code];
    if (next && !e.repeat) queueTurn(next);
  }

  function onKeyUp(e: KeyboardEvent) {
    if (e.code === "Space") accelerating = false;
  }

  function onBlur() {
    accelerating = false;
    turns = [];
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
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
      // Un momento final pendiente se descarta: la partida anterior no avisa de su fin.
      if (destroyed || !ready) return;
      newSession();
      setPhase("playing");
      emitStats();
    },
    pause() {
      paused = true;
      accelerating = false;
      turns = [];
    },
    resume() {
      paused = false;
      // El tiempo en pausa nunca se simula.
      lastTime = null;
    },
    press(input: EngineInput) {
      if (!isActive()) return;
      if (
        input === "up" ||
        input === "down" ||
        input === "left" ||
        input === "right"
      )
        queueTurn(input);
    },
    hold(input: EngineInput, down: boolean) {
      if (input !== "a") return;
      if (!down) {
        accelerating = false;
        return;
      }
      if (isActive()) accelerating = true;
    },
    setSkin(skin) {
      pal = SKINS[skin];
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
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    },
  };
}

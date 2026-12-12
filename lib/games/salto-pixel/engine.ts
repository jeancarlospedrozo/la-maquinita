// Motor de Salto Pixel: juego original de plataformas en subida, sin React y sin efectos al
// importar. Se crea con createSaltoPixelEngine() dentro de un efecto y se libera con destroy().
// No dibuja texto: pausa, fin de partida y marcadores son del portal.
// Contrato: specs/008-game-skins/contracts/skins.md (v2.2) y
// specs/009-salto-pixel-integration/contracts/engine-entry.md

import type {
  EngineEvents,
  EngineHandle,
  EngineInput,
  EngineOptions,
} from "../engine";
import {
  BLINK_PERIOD_MS,
  buildStage,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  type Coin,
  COIN_PICKUP,
  COIN_POINTS,
  COIN_R,
  CULL_MARGIN,
  ENDING_MS,
  FOLLOW_LINE,
  GOAL,
  GRAVITY,
  LIFE_BONUS,
  MAX_DELTA,
  MAX_FALL,
  MOVE_SPEED,
  PIXEL_SIZE,
  type Platform,
  PLATFORM_H,
  PLATFORM_POINTS,
  RESCUE_MS,
  RESCUE_OFFSET,
  RESCUE_W,
  SIM_STEP_MS,
  SQUASH_MS,
  STAGE_PARAMS,
  stageBonus,
  STAGES,
  START_LIVES,
  START_PLATFORM,
  V_JUMP,
  V_SPRING,
} from "./rules";
import { SKINS } from "./skins";

const PREVENT_KEYS = ["ArrowLeft", "ArrowRight", "Space"];
const LEFT_KEYS = ["ArrowLeft", "KeyA"];
const RIGHT_KEYS = ["ArrowRight", "KeyD"];
const HELD_KEYS = new Set([...LEFT_KEYS, ...RIGHT_KEYS]);

type Phase = "idle" | "playing" | "won" | "lost";
type Stats = { score: number; lives: number; level: number };
type Dot = { x: number; y: number; layer: number };

/** Paralaje de los puntos de fondo respecto a la cámara, por capa. */
const DOT_LAYERS = [0.2, 0.35, 0.5];
const DOT_COUNT = 40;

/** Distancia horizontal más corta en un campo que da la vuelta. */
function wrapDist(a: number, b: number) {
  const d = Math.abs(a - b) % CANVAS_WIDTH;
  return Math.min(d, CANVAS_WIDTH - d);
}

export function createSaltoPixelEngine(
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
  const reduced = () => motion?.matches ?? false;

  const dots: Dot[] = Array.from({ length: DOT_COUNT }, (_, i) => ({
    x: Math.random() * CANVAS_WIDTH,
    y: Math.random() * CANVAS_HEIGHT,
    layer: i % DOT_LAYERS.length,
  }));

  // --- Estado de la partida ---
  /** `x` = borde izquierdo (0–450, da la vuelta); `h` = altitud del borde inferior. */
  let pixel = {
    x: 0,
    h: 0,
    vy: 0,
    look: 1,
    extraJumpUsed: false,
    squashLeft: 0,
  };
  let platforms: Platform[] = [];
  let coins: Coin[] = [];
  /** Línea de fin de cada tramo (índice = tramo − 1); la del tramo 5 no se usa. */
  let stageTops: number[] = [];
  let goal = { x: 0, bottom: 0 };
  let rescue: { platform: Platform; left: number } | null = null;
  let camBottom = 0;
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  /** Tiempo de juego (ms) para animaciones; no avanza en pausa. */
  let clock = 0;
  let ending: {
    won: boolean;
    left: number;
    fromX: number;
    fromH: number;
  } | null = null;
  let phase: Phase = "idle";
  /** La escena de "PRESS START" ya es una partida nueva: start() no la vuelve a generar. */
  let fresh = false;
  let paused = false;
  let ended = false;
  let ready = false;
  let destroyed = false;
  let lastTime: number | null = null;
  let accum = 0;
  let frame = 0;
  let lastStats: Stats | null = null;
  /** Las teclas anteriores a este instante se ignoran (la que empieza la partida no juega). */
  let ignoreKeysBefore = 0;
  const keys = new Set<string>();
  const touchHeld = new Set<EngineInput>();

  const isActive = () =>
    phase === "playing" && !paused && !ending && !destroyed;

  function emitStats() {
    if (destroyed || ended) return;
    if (
      lastStats &&
      lastStats.score === score &&
      lastStats.lives === lives &&
      lastStats.level === level
    )
      return;
    lastStats = { score, lives, level };
    events.onStats({ ...lastStats });
  }

  function setPhase(nextPhase: Phase) {
    if (phase === nextPhase) return;
    phase = nextPhase;
    if (!destroyed) events.onPhase(nextPhase);
  }

  function clearHeld() {
    keys.clear();
    touchHeld.clear();
  }

  function newSession() {
    const start: Platform = {
      kind: "start",
      x: (CANVAS_WIDTH - START_PLATFORM.w) / 2,
      top: START_PLATFORM.top,
      w: START_PLATFORM.w,
      vx: 0,
      stage: 0,
      scored: true,
    };
    platforms = [start];
    coins = [];
    stageTops = [];
    let base = start.top;
    for (let n = 1; n <= STAGES; n++) {
      const stage = buildStage(n, base, Math.random);
      platforms.push(...stage.platforms);
      coins.push(...stage.coins);
      stageTops.push(stage.top);
      base = stage.top;
    }
    const last = platforms[platforms.length - 1];
    goal = { x: (CANVAS_WIDTH - GOAL.w) / 2, bottom: last.top + GOAL.above };
    pixel = {
      x: (CANVAS_WIDTH - PIXEL_SIZE) / 2,
      h: start.top,
      vy: V_JUMP,
      look: 1,
      extraJumpUsed: false,
      squashLeft: 0,
    };
    rescue = null;
    camBottom = 0;
    score = 0;
    lives = START_LIVES;
    level = 1;
    clock = 0;
    ending = null;
    ended = false;
    paused = false;
    lastStats = null;
    lastTime = null;
    accum = 0;
    clearHeld();
    ignoreKeysBefore = performance.now();
    fresh = true;
  }

  // --- Reglas ---

  const heldLeft = () =>
    touchHeld.has("left") || LEFT_KEYS.some((k) => keys.has(k));
  const heldRight = () =>
    touchHeld.has("right") || RIGHT_KEYS.some((k) => keys.has(k));

  /** Un salto extra por vuelo: fija la velocidad del rebote normal, nunca la suma. */
  function extraJump() {
    if (!isActive() || pixel.extraJumpUsed) return;
    pixel.vy = V_JUMP;
    pixel.extraJumpUsed = true;
  }

  /** ¿Se solapan en horizontal el pixel y [left, left + w], contando la vuelta por los bordes? */
  function overlapsX(left: number, w: number) {
    return [0, -CANVAS_WIDTH].some(
      (o) => pixel.x + o < left + w && pixel.x + o + PIXEL_SIZE > left,
    );
  }

  function startEnding(won: boolean) {
    ending = { won, left: ENDING_MS, fromX: pixel.x, fromH: pixel.h };
    clearHeld();
  }

  function fall() {
    lives--;
    if (lives <= 0) {
      startEnding(false);
      return;
    }
    // Rescate: centrado, cerca del borde inferior, con el pixel ya rebotando encima.
    const platform: Platform = {
      kind: "rescue",
      x: (CANVAS_WIDTH - RESCUE_W) / 2,
      top: camBottom + RESCUE_OFFSET,
      w: RESCUE_W,
      vx: 0,
      stage: 0,
      scored: true,
    };
    if (rescue) platforms = platforms.filter((p) => p !== rescue?.platform);
    platforms.push(platform);
    rescue = { platform, left: RESCUE_MS };
    pixel.x = (CANVAS_WIDTH - PIXEL_SIZE) / 2;
    pixel.h = platform.top;
    pixel.vy = V_JUMP;
    pixel.extraJumpUsed = false;
    pixel.squashLeft = SQUASH_MS;
  }

  /** Un paso fijo de simulación, en el orden de research R7. */
  function simulate(ms: number) {
    const s = ms / 1000;

    // 1. Movimiento horizontal con vuelta por los bordes.
    const dir = (heldRight() ? 1 : 0) - (heldLeft() ? 1 : 0);
    if (dir !== 0) pixel.look = dir;
    pixel.x =
      (((pixel.x + dir * MOVE_SPEED * s) % CANVAS_WIDTH) + CANVAS_WIDTH) %
      CANVAS_WIDTH;

    // 2. Gravedad.
    const prevBottom = pixel.h;
    pixel.vy = Math.max(pixel.vy - GRAVITY * s, -MAX_FALL);
    pixel.h += pixel.vy * s;

    // 3. Plataformas móviles: van y vuelven dentro del campo (no dan la vuelta).
    for (const p of platforms) {
      if (p.kind !== "moving") continue;
      p.x += p.vx * s;
      const max = CANVAS_WIDTH - p.w;
      if (p.x < 0) {
        p.x = -p.x;
        p.vx = Math.abs(p.vx);
      } else if (p.x > max) {
        p.x = 2 * max - p.x;
        p.vx = -Math.abs(p.vx);
      }
    }

    // 4. Aterrizaje (solo cayendo; sólidas solo desde arriba): gana la más alta.
    if (pixel.vy <= 0) {
      let landed: Platform | null = null;
      for (const p of platforms)
        if (
          p.top <= prevBottom &&
          p.top >= pixel.h &&
          overlapsX(p.x, p.w) &&
          (!landed || p.top > landed.top)
        )
          landed = p;
      if (landed) {
        pixel.h = landed.top;
        pixel.vy = landed.kind === "spring" ? V_SPRING : V_JUMP;
        pixel.extraJumpUsed = false;
        pixel.squashLeft = SQUASH_MS;
        if (!landed.scored) {
          landed.scored = true;
          score += PLATFORM_POINTS;
        }
        if (landed.kind === "fragile") {
          const gone = landed;
          platforms = platforms.filter((p) => p !== gone);
        }
      }
    }

    // 5. Monedas.
    const cx = pixel.x + PIXEL_SIZE / 2;
    const cy = pixel.h + PIXEL_SIZE / 2;
    coins = coins.filter((c) => {
      if (Math.hypot(wrapDist(cx, c.x), cy - c.h) >= COIN_PICKUP) return true;
      score += COIN_POINTS;
      return false;
    });

    // 6. Fin de tramo: un muelle puede cruzar dos líneas en el mismo vuelo.
    while (level < STAGES && pixel.h > stageTops[level - 1]) {
      score += stageBonus(level);
      level++;
    }

    // 7. Meta: antes de mirar la caída, así tocarla gana.
    if (
      level === STAGES &&
      overlapsX(goal.x, GOAL.w) &&
      pixel.h < goal.bottom + GOAL.h &&
      pixel.h + PIXEL_SIZE > goal.bottom
    ) {
      score += stageBonus(STAGES) + LIFE_BONUS * lives;
      startEnding(true);
      return;
    }

    // 8. Cámara: sigue al pixel hacia arriba y en los tramos 4–5 sube sola (salvo con rescate).
    camBottom = Math.max(camBottom, pixel.h + PIXEL_SIZE - FOLLOW_LINE);
    const rise = STAGE_PARAMS[level - 1].autoRise;
    if (rise > 0 && !rescue) camBottom += rise * s;
    const cull = camBottom - CULL_MARGIN;
    if (platforms.some((p) => p.top < cull))
      platforms = platforms.filter((p) => p.top >= cull);
    if (coins.some((c) => c.h < cull)) coins = coins.filter((c) => c.h >= cull);
    if (rescue && !platforms.includes(rescue.platform)) rescue = null;

    if (pixel.h + PIXEL_SIZE < camBottom) {
      fall();
      if (ending) return;
    }

    // 9. Temporizadores.
    pixel.squashLeft = Math.max(0, pixel.squashLeft - ms);
    if (rescue) {
      rescue.left -= ms;
      if (rescue.left <= 0) {
        const gone = rescue.platform;
        platforms = platforms.filter((p) => p !== gone);
        rescue = null;
      }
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
    clock += dt;
    if (ending) {
      ending.left -= dt;
      if (ending.left <= 0) finish();
      return;
    }
    accum += dt;
    while (accum >= SIM_STEP_MS && !ending) {
      accum -= SIM_STEP_MS;
      simulate(SIM_STEP_MS);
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

  /** Altitud → coordenada vertical del lienzo. */
  const screenY = (h: number) => CANVAS_HEIGHT - (h - camBottom);

  /** true en la mitad visible de cada periodo de parpadeo. */
  const blinkOn = (ms: number, period = BLINK_PERIOD_MS) =>
    Math.floor(ms / (period / 2)) % 2 === 0;

  function glow(color: string, blur: number) {
    if (!ctx) return;
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
  }

  function roundRect(x: number, y: number, w: number, h: number, r: number) {
    if (!ctx) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawDots() {
    if (!ctx) return;
    for (const d of dots) {
      const look = pal.dots[d.layer];
      const y =
        (((d.y + camBottom * DOT_LAYERS[d.layer]) % CANVAS_HEIGHT) +
          CANVAS_HEIGHT) %
        CANVAS_HEIGHT;
      ctx.globalAlpha = look.alpha;
      ctx.fillStyle = look.color;
      ctx.fillRect(d.x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlatform(p: Platform) {
    if (!ctx) return;
    const y = screenY(p.top);
    if (y < -20 || y > CANVAS_HEIGHT + 20) return;
    ctx.save();
    if (p.kind === "rescue") {
      const left = rescue?.platform === p ? rescue.left : 0;
      if (reduced()) ctx.globalAlpha = pal.rescueReducedAlpha;
      else if (!blinkOn(left)) {
        ctx.restore();
        return;
      }
      glow(pal.rescue, pal.glow.rescue);
      ctx.strokeStyle = pal.rescue;
      ctx.lineWidth = 2;
      if (pal.rescueDashed) ctx.setLineDash([6, 4]);
      roundRect(p.x + 1, y + 1, p.w - 2, PLATFORM_H - 2, 3);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const color =
      p.kind === "moving"
        ? pal.moving
        : p.kind === "fragile"
          ? pal.fragile
          : p.kind === "spring"
            ? pal.spring
            : pal.platform;
    const blur =
      p.kind === "moving"
        ? pal.glow.moving
        : p.kind === "fragile"
          ? pal.glow.fragile
          : pal.glow.platform;
    glow(color, blur);
    ctx.fillStyle = color;
    roundRect(p.x, y, p.w, PLATFORM_H, 3);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (p.kind === "fragile") {
      // Dos muescas que marcan que se desmorona.
      ctx.fillStyle = pal.crack;
      for (const f of [0.33, 0.66]) {
        const mx = p.x + p.w * f;
        ctx.beginPath();
        ctx.moveTo(mx - 4, y);
        ctx.lineTo(mx + 4, y);
        ctx.lineTo(mx, y + 7);
        ctx.closePath();
        ctx.fill();
      }
    } else if (p.kind === "moving") {
      // Flechas en los extremos.
      ctx.fillStyle = pal.movingMark;
      const cy = y + PLATFORM_H / 2;
      ctx.beginPath();
      ctx.moveTo(p.x + 4, cy);
      ctx.lineTo(p.x + 10, cy - 4);
      ctx.lineTo(p.x + 10, cy + 4);
      ctx.closePath();
      ctx.moveTo(p.x + p.w - 4, cy);
      ctx.lineTo(p.x + p.w - 10, cy - 4);
      ctx.lineTo(p.x + p.w - 10, cy + 4);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === "spring") {
      // Muelle en zigzag con su tapa.
      const mx = p.x + p.w / 2;
      glow(pal.coil, pal.glow.coil);
      ctx.strokeStyle = pal.coil;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx - 8, y);
      ctx.lineTo(mx + 8, y - 3);
      ctx.lineTo(mx - 8, y - 6);
      ctx.lineTo(mx + 8, y - 9);
      ctx.stroke();
      ctx.fillStyle = pal.coil;
      ctx.fillRect(mx - 9, y - 12, 18, 3);
    }
    ctx.restore();
  }

  function drawCoin(c: Coin) {
    if (!ctx) return;
    const y = screenY(c.h);
    if (y < -20 || y > CANVAS_HEIGHT + 20) return;
    const spin = reduced() ? 1 : 0.4 + 0.6 * Math.abs(Math.cos(clock / 300));
    ctx.save();
    glow(pal.coin, pal.glow.coin);
    ctx.fillStyle = pal.coin;
    ctx.beginPath();
    ctx.ellipse(c.x, y, COIN_R * spin, COIN_R, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = pal.coinShine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x, y - COIN_R * 0.5);
    ctx.lineTo(c.x, y + COIN_R * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawBorders() {
    if (!ctx) return;
    ctx.save();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 6]);
    for (const top of stageTops.slice(0, STAGES - 1)) {
      const y = Math.round(screenY(top)) + 0.5;
      if (y < 0 || y > CANVAS_HEIGHT) continue;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGoal(on: boolean, pulse: number) {
    if (!ctx) return;
    const top = screenY(goal.bottom + GOAL.h);
    if (top > CANVAS_HEIGHT || top + GOAL.h + 20 < 0) return;
    const { x } = goal;
    ctx.save();
    // Pie del monitor.
    ctx.fillStyle = pal.monitor;
    ctx.fillRect(x + GOAL.w / 2 - 12, top + GOAL.h, 24, 8);
    ctx.fillRect(x + GOAL.w / 2 - 30, top + GOAL.h + 8, 60, 4);
    glow(pal.monitor, pal.glow.monitor);
    roundRect(x, top, GOAL.w, GOAL.h, 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (on) glow(pal.screenOn, pal.glow.screenOn * pulse);
    ctx.fillStyle = on ? pal.screenOn : pal.screenOff;
    roundRect(x + 8, top + 8, GOAL.w - 16, GOAL.h - 16, 3);
    ctx.fill();
    ctx.restore();
  }

  type PixelLook = {
    color: string;
    blur: number;
    xEyes?: boolean;
    scale?: number;
    alpha?: number;
  };

  /** Dibuja el pixel con su esquina superior izquierda en (x, y), con squash y escala. */
  function drawPixelAt(x: number, y: number, look: PixelLook) {
    if (!ctx) return;
    const squash = !reduced() && pixel.squashLeft > 0 && !ending;
    const scale = look.scale ?? 1;
    const w = PIXEL_SIZE * scale * (squash ? 1.2 : 1);
    const h = PIXEL_SIZE * scale * (squash ? 0.8 : 1);
    const left = x + (PIXEL_SIZE - w) / 2;
    const top = y + PIXEL_SIZE - h;
    const k = w / PIXEL_SIZE;
    const kh = h / PIXEL_SIZE;
    ctx.save();
    ctx.globalAlpha = look.alpha ?? 1;
    glow(look.color, look.blur);
    ctx.fillStyle = look.color;
    roundRect(left, top, w, h, 3 * k);
    ctx.fill();
    ctx.shadowBlur = 0;
    const shift = pixel.look * 2 * k;
    for (const ex of [5, 13]) {
      const eyeX = left + ex * k + shift;
      const eyeY = top + 6 * kh;
      if (look.xEyes) {
        ctx.strokeStyle = pal.lossEye;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(eyeX, eyeY);
        ctx.lineTo(eyeX + 6 * k, eyeY + 6 * kh);
        ctx.moveTo(eyeX + 6 * k, eyeY);
        ctx.lineTo(eyeX, eyeY + 6 * kh);
        ctx.stroke();
      } else {
        ctx.fillStyle = pal.eye;
        ctx.fillRect(eyeX, eyeY, 6 * k, 7 * kh);
        ctx.fillStyle = pal.pupil;
        ctx.fillRect(
          eyeX + (pixel.look > 0 ? 3 : 0) * k,
          eyeY + 2 * kh,
          3 * k,
          4 * kh,
        );
      }
    }
    ctx.restore();
  }

  /** El pixel en su sitio; si cruza un borde, también al otro lado. */
  function drawPixel(look: PixelLook) {
    const y = screenY(pixel.h + PIXEL_SIZE);
    drawPixelAt(pixel.x, y, look);
    if (pixel.x + PIXEL_SIZE > CANVAS_WIDTH)
      drawPixelAt(pixel.x - CANVAS_WIDTH, y, look);
  }

  function drawEnding() {
    if (!ending) return;
    const rm = reduced();
    const elapsed = Math.min(ENDING_MS, ENDING_MS - ending.left);
    const k = elapsed / ENDING_MS;
    if (ending.won) {
      // El pixel entra en su pantalla, que se enciende y late.
      const pulse = rm ? 1 : 0.6 + 0.4 * Math.sin(elapsed / 80);
      drawGoal(true, pulse);
      const t = rm ? 1 : Math.min(1, k * 2);
      const tx = goal.x + (GOAL.w - PIXEL_SIZE) / 2;
      const th = goal.bottom + (GOAL.h - PIXEL_SIZE) / 2;
      const x = ending.fromX + (tx - ending.fromX) * t;
      const h = ending.fromH + (th - ending.fromH) * t;
      drawPixelAt(x, screenY(h + PIXEL_SIZE), {
        color: pal.pixel,
        blur: pal.glow.pixel,
        scale: rm ? 0.6 : 1 - 0.4 * k,
      });
      return;
    }
    // Perdió: asoma por el borde inferior con ojos en X y se hunde.
    const sink = rm ? 0 : k * (PIXEL_SIZE / 2);
    drawPixelAt(ending.fromX, CANVAS_HEIGHT - PIXEL_SIZE / 2 + sink, {
      color: pal.loss,
      blur: pal.glow.loss,
      xEyes: true,
    });
  }

  function draw() {
    if (!ctx) return;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawDots();
    drawBorders();
    if (!ending?.won) drawGoal(false, 1);
    for (const p of platforms) drawPlatform(p);
    for (const c of coins) drawCoin(c);
    if (ending) drawEnding();
    else drawPixel({ color: pal.pixel, blur: pal.glow.pixel });
  }

  // --- Entrada: teclado y cruceta ---

  function onKeyDown(e: KeyboardEvent) {
    if (!isActive()) return;
    if (PREVENT_KEYS.includes(e.code)) e.preventDefault();
    if (e.timeStamp <= ignoreKeysBefore) return;
    if (e.code === "Space") {
      if (!e.repeat) extraJump();
      return;
    }
    if (HELD_KEYS.has(e.code)) keys.add(e.code);
  }

  function onKeyUp(e: KeyboardEvent) {
    keys.delete(e.code);
  }

  // La escena de "PRESS START" ya es la partida que empieza.
  newSession();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearHeld);
  frame = requestAnimationFrame(loop);

  return {
    start() {
      if (destroyed || !ready || phase !== "idle") return;
      if (!fresh) newSession();
      fresh = false;
      ignoreKeysBefore = performance.now();
      lastTime = null;
      setPhase("playing");
      emitStats();
    },
    restart() {
      // Un momento final pendiente se descarta: la partida anterior no avisa de su fin.
      if (destroyed || !ready) return;
      newSession();
      fresh = false;
      setPhase("playing");
      emitStats();
    },
    pause() {
      paused = true;
      clearHeld();
    },
    resume() {
      paused = false;
      // El tiempo en pausa nunca se simula, y la tecla que reanuda no juega.
      lastTime = null;
      ignoreKeysBefore = performance.now();
    },
    press(input: EngineInput) {
      if (input === "a") extraJump();
    },
    hold(input: EngineInput, down: boolean) {
      if (!down) {
        touchHeld.delete(input);
        return;
      }
      if (isActive() && (input === "left" || input === "right"))
        touchHeld.add(input);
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
      window.removeEventListener("blur", clearHeld);
    },
  };
}

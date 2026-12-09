// Motor de Cometa Loca: juego original de esquivar y disparar, sin React y sin efectos al
// importar. Se crea con createCometaLocaEngine() dentro de un efecto y se libera con destroy().
// No dibuja texto: pausa, fin de partida y marcadores son del portal.
// Contrato: specs/008-game-skins/contracts/skins.md (v2.2) y
// specs/007-cometa-loca-integration/contracts/engine-entry.md

import type {
  EngineEvents,
  EngineHandle,
  EngineInput,
  EngineOptions,
} from "../engine";
import {
  ASTEROID_HP,
  ASTEROID_POINTS,
  ASTEROID_RADIUS,
  type AsteroidSize,
  BLINK_PERIOD_MS,
  buildWave,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  ENDING_MS,
  fallSpeed,
  FIRE_INTERVAL_MS,
  GAUGE_MAX,
  MAX_DELTA,
  MAX_SHOTS,
  multiplier,
  RECOVERY_MS,
  SCRAP_PICKUP,
  SCRAP_POINTS,
  SCRAP_SIZE,
  SHIELD_FADE_MS,
  SHIELD_MS,
  SHIELD_RADIUS,
  SHIP_HIT_FACTOR,
  SHIP_MAX_X,
  SHIP_MAX_Y,
  SHIP_MIN_X,
  SHIP_MIN_Y,
  SHIP_RADIUS,
  SHIP_SPEED,
  SHIP_START,
  SHOT_LENGTH,
  SHOT_SPEED,
  SIM_STEP_MS,
  type SpawnEvent,
  START_LIVES,
  WAVE_MS,
  waveBonus,
  WAVES,
  WIN_LIFE_BONUS,
} from "./rules";
import { SKINS } from "./skins";

const PREVENT_KEYS = [
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
];

const HELD_KEYS = new Set([...PREVENT_KEYS, "KeyW", "KeyA", "KeyS", "KeyD"]);

const DIR_KEYS: Record<"left" | "right" | "up" | "down", string[]> = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
};

type Phase = "idle" | "playing" | "won" | "lost";
type Stats = { score: number; lives: number; level: number };

type Shot = { x: number; y: number };
type Asteroid = {
  x: number;
  y: number;
  r: number;
  size: AsteroidSize;
  hp: number;
  vy: number;
  /** Factor de radio de cada uno de los 9 vértices. */
  shape: number[];
  angle: number;
  spin: number;
  /** Índice en `pal.asteroids` (0 o 1), elegido al aparecer. */
  color: 0 | 1;
  /** Ángulos de las grietas, una por impacto recibido. */
  cracks: number[];
};
type Scrap = { x: number; y: number; vy: number; angle: number };
type Star = { x: number; y: number; layer: number };

const STAR_LAYERS = [
  { count: 40, speed: 12, size: 1 },
  { count: 30, speed: 24, size: 1.5 },
  { count: 20, speed: 48, size: 2 },
];

const dist = (ax: number, ay: number, bx: number, by: number) =>
  Math.hypot(ax - bx, ay - by);

export function createCometaLocaEngine(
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

  const stars: Star[] = STAR_LAYERS.flatMap((l, layer) =>
    Array.from({ length: l.count }, () => ({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      layer,
    })),
  );

  // --- Estado de la partida ---
  let ship = { x: SHIP_START.x, y: SHIP_START.y, recoveryLeft: 0 };
  let fireCooldown = 0;
  let shots: Shot[] = [];
  let asteroids: Asteroid[] = [];
  let scrap: Scrap[] = [];
  let gauge = GAUGE_MAX;
  let shieldLeft = 0;
  let chain = 0;
  let score = 0;
  let lives = START_LIVES;
  let wave = 1;
  let waveElapsed = 0;
  let schedule: SpawnEvent[] = [];
  let next = 0;
  let ending: { won: boolean; left: number } | null = null;
  let phase: Phase = "idle";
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
      lastStats.level === wave
    )
      return;
    lastStats = { score, lives, level: wave };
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
    ship = { x: SHIP_START.x, y: SHIP_START.y, recoveryLeft: 0 };
    fireCooldown = 0;
    shots = [];
    asteroids = [];
    scrap = [];
    gauge = GAUGE_MAX;
    shieldLeft = 0;
    chain = 0;
    score = 0;
    lives = START_LIVES;
    wave = 1;
    waveElapsed = 0;
    schedule = buildWave(1, Math.random);
    next = 0;
    ending = null;
    ended = false;
    paused = false;
    lastStats = null;
    lastTime = null;
    accum = 0;
    clearHeld();
    ignoreKeysBefore = performance.now();
  }

  // --- Reglas ---

  const held = (dir: keyof typeof DIR_KEYS) =>
    touchHeld.has(dir) || DIR_KEYS[dir].some((k) => keys.has(k));
  const firing = () => keys.has("Space") || touchHeld.has("a");

  function activateShield() {
    if (!isActive() || gauge < GAUGE_MAX || shieldLeft > 0) return;
    shieldLeft = SHIELD_MS;
    gauge = 0;
  }

  /** Posición horizontal al azar que no se monte sobre lo que acaba de entrar por arriba. */
  function spawnX(r: number) {
    let x = 0;
    for (let tries = 0; tries < 6; tries++) {
      x = r + 4 + Math.random() * (CANVAS_WIDTH - 2 * r - 8);
      const clear =
        asteroids.every((a) => a.y > 80 || Math.abs(a.x - x) > a.r + r + 4) &&
        scrap.every((s) => s.y > 80 || Math.abs(s.x - x) > r + 14);
      if (clear) break;
    }
    return x;
  }

  function spawn(event: SpawnEvent) {
    const vy = fallSpeed(wave);
    if (event.kind === "scrap") {
      scrap.push({
        x: spawnX(SCRAP_SIZE),
        y: -SCRAP_SIZE,
        vy,
        angle: Math.random() * Math.PI,
      });
      return;
    }
    const r = ASTEROID_RADIUS[event.size];
    asteroids.push({
      x: spawnX(r),
      y: -r,
      r,
      size: event.size,
      hp: ASTEROID_HP[event.size],
      vy,
      shape: Array.from({ length: 9 }, () => 0.75 + Math.random() * 0.25),
      angle: Math.random() * Math.PI * 2,
      spin: (0.3 + Math.random() * 0.5) * (Math.random() < 0.5 ? -1 : 1),
      color: Math.random() < 0.5 ? 0 : 1,
      cracks: [],
    });
  }

  function startEnding(won: boolean) {
    ending = { won, left: ENDING_MS };
    clearHeld();
  }

  /** Un paso fijo de simulación, en el orden de research R4. */
  function simulate(ms: number) {
    const s = ms / 1000;

    // 1. Nave.
    let dx = (held("right") ? 1 : 0) - (held("left") ? 1 : 0);
    let dy = (held("down") ? 1 : 0) - (held("up") ? 1 : 0);
    if (dx !== 0 && dy !== 0) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }
    ship.x = Math.min(
      SHIP_MAX_X,
      Math.max(SHIP_MIN_X, ship.x + dx * SHIP_SPEED * s),
    );
    ship.y = Math.min(
      SHIP_MAX_Y,
      Math.max(SHIP_MIN_Y, ship.y + dy * SHIP_SPEED * s),
    );

    // 2. Disparo automático mientras se mantiene.
    fireCooldown = Math.max(0, fireCooldown - ms);
    if (firing() && fireCooldown <= 0 && shots.length < MAX_SHOTS) {
      shots.push({ x: ship.x, y: ship.y - 22 });
      fireCooldown = FIRE_INTERVAL_MS;
    }

    // 3. Apariciones del calendario (solo en los primeros 28 s de la ola).
    while (next < schedule.length && schedule[next].at <= waveElapsed)
      spawn(schedule[next++]);

    // 4. Movimiento.
    for (const shot of shots) shot.y -= SHOT_SPEED * s;
    const spin = !reduced();
    for (const a of asteroids) {
      a.y += a.vy * s;
      if (spin) a.angle += a.spin * s;
    }
    for (const p of scrap) {
      p.y += p.vy * s;
      if (spin) p.angle += 2 * s;
    }

    // 5. Disparos contra asteroides: cada disparo se queda en el primero que toca.
    shots = shots.filter((shot) => {
      const target = asteroids.find(
        (a) => a.hp > 0 && dist(shot.x, shot.y, a.x, a.y) < a.r,
      );
      if (!target) return true;
      target.hp--;
      target.cracks.push(Math.random() * Math.PI * 2);
      if (target.hp === 0)
        score += ASTEROID_POINTS[target.size] * multiplier(chain);
      return false;
    });

    // 6. El escudo rompe sin puntos lo que toca.
    if (shieldLeft > 0)
      for (const a of asteroids)
        if (a.hp > 0 && dist(ship.x, ship.y, a.x, a.y) < SHIELD_RADIUS + a.r)
          a.hp = 0;

    // 7. Recoger chatarra: puntos con la cadena de antes de esta pieza.
    scrap = scrap.filter((p) => {
      if (dist(ship.x, ship.y, p.x, p.y) >= SCRAP_PICKUP) return true;
      score += SCRAP_POINTS * multiplier(chain);
      chain++;
      gauge = Math.min(gauge + 1, GAUGE_MAX);
      return false;
    });

    // 8. Impacto: una sola vida por instante (la recuperación protege del resto).
    if (shieldLeft <= 0 && ship.recoveryLeft <= 0) {
      const hit = asteroids.find(
        (a) =>
          a.hp > 0 &&
          dist(ship.x, ship.y, a.x, a.y) < SHIP_RADIUS + SHIP_HIT_FACTOR * a.r,
      );
      if (hit) {
        hit.hp = 0;
        lives--;
        chain = 0;
        ship.recoveryLeft = RECOVERY_MS;
        if (lives <= 0) {
          startEnding(false);
          return;
        }
      }
    }

    // 9. Fuera de pantalla.
    shots = shots.filter((shot) => shot.y + SHOT_LENGTH > 0);
    asteroids = asteroids.filter((a) => a.hp > 0 && a.y - a.r <= CANVAS_HEIGHT);
    scrap = scrap.filter((p) => {
      if (p.y - SCRAP_SIZE <= CANVAS_HEIGHT) return true;
      chain = 0; // chatarra perdida: se rompe la cadena
      return false;
    });

    // 10. Temporizadores; la ola va al final, así un impacto mortal gana a la victoria.
    shieldLeft = Math.max(0, shieldLeft - ms);
    ship.recoveryLeft = Math.max(0, ship.recoveryLeft - ms);
    waveElapsed += ms;
    if (waveElapsed >= WAVE_MS) {
      score += waveBonus(wave);
      if (wave < WAVES) {
        wave++;
        waveElapsed -= WAVE_MS;
        schedule = buildWave(wave, Math.random);
        next = 0;
      } else {
        score += WIN_LIFE_BONUS * lives;
        startEnding(true);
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
    if (!reduced())
      for (const star of stars) {
        star.y += (STAR_LAYERS[star.layer].speed * dt) / 1000;
        if (star.y > CANVAS_HEIGHT) star.y -= CANVAS_HEIGHT;
      }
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

  /** true en la mitad visible de cada periodo de parpadeo. */
  const blinkOn = (ms: number, period = BLINK_PERIOD_MS) =>
    Math.floor(ms / (period / 2)) % 2 === 0;

  function glow(color: string, blur: number) {
    if (!ctx) return;
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
  }

  function drawStars() {
    if (!ctx) return;
    for (const star of stars) {
      const l = STAR_LAYERS[star.layer];
      const look = pal.stars[star.layer];
      ctx.globalAlpha = look.alpha;
      ctx.fillStyle = look.color;
      ctx.fillRect(star.x, star.y, l.size, l.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawAsteroid(a: Asteroid) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    ctx.beginPath();
    a.shape.forEach((f, i) => {
      const t = (i / a.shape.length) * Math.PI * 2;
      const px = Math.cos(t) * a.r * f;
      const py = Math.sin(t) * a.r * f;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    const color = pal.asteroids[a.color];
    if (pal.asteroidFillAlpha > 0) {
      ctx.globalAlpha = pal.asteroidFillAlpha;
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    glow(color, pal.glow.asteroid);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = pal.crackAlpha;
    ctx.lineWidth = 2;
    for (const c of a.cracks) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(c) * a.r * 0.15, Math.sin(c) * a.r * 0.15);
      ctx.lineTo(
        Math.cos(c + 0.3) * a.r * 0.45,
        Math.sin(c + 0.3) * a.r * 0.45,
      );
      ctx.lineTo(Math.cos(c) * a.r * 0.7, Math.sin(c) * a.r * 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawScrap(p: Scrap) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    glow(pal.scrap, pal.glow.scrap);
    ctx.fillStyle = pal.scrap;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI * 2;
      const px = Math.cos(t) * SCRAP_SIZE;
      const py = Math.sin(t) * SCRAP_SIZE;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = pal.scrapHole;
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShip(color: string, alpha = 1) {
    if (!ctx) return;
    const { x, y } = ship;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Llama del motor (fija).
    if (pal.glow.flame > 0) glow(pal.flame, pal.glow.flame);
    ctx.fillStyle = pal.flame;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 18);
    ctx.lineTo(x + 6, y + 18);
    ctx.lineTo(x, y + 30);
    ctx.closePath();
    ctx.fill();
    glow(color, pal.glow.ship);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 20);
    ctx.lineTo(x + 18, y + 20);
    ctx.lineTo(x, y + 12);
    ctx.lineTo(x - 18, y + 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPlayerShip() {
    if (!ctx) return;
    const rm = reduced();
    if (ending) {
      const elapsed = Math.min(ENDING_MS, ENDING_MS - ending.left);
      if (ending.won) {
        drawShip(rm || blinkOn(elapsed) ? pal.winFlash[0] : pal.winFlash[1]);
        return;
      }
      if (rm) {
        drawShip(pal.burstStill);
        return;
      }
      // Estallido en rojo: líneas que se alejan y se apagan.
      const k = elapsed / ENDING_MS;
      const d = 10 + k * 70;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      glow(pal.burst, pal.glow.burst);
      ctx.strokeStyle = pal.burst;
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(
          ship.x + Math.cos(t) * d * 0.4,
          ship.y + Math.sin(t) * d * 0.4,
        );
        ctx.lineTo(ship.x + Math.cos(t) * d, ship.y + Math.sin(t) * d);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (ship.recoveryLeft > 0) {
      if (rm) drawShip(pal.ship, 0.5);
      else if (blinkOn(ship.recoveryLeft)) drawShip(pal.ship);
      return;
    }
    drawShip(pal.ship);
  }

  function drawShield() {
    if (!ctx || shieldLeft <= 0) return;
    const alpha = Math.min(1, shieldLeft / SHIELD_FADE_MS);
    ctx.save();
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, SHIELD_RADIUS, 0, Math.PI * 2);
    if (pal.shieldFillAlpha > 0) {
      ctx.globalAlpha = alpha * pal.shieldFillAlpha;
      ctx.fillStyle = pal.shield;
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
    glow(pal.shield, pal.glow.shield);
    ctx.strokeStyle = pal.shield;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  /** Multiplicador (5 puntos, arriba a la izquierda) y carga del escudo (5 segmentos, derecha). */
  function drawIndicators() {
    if (!ctx) return;
    const lit = multiplier(chain);
    for (let i = 0; i < 5; i++) {
      ctx.save();
      if (i < lit) glow(pal.multOn, pal.glow.multOn);
      ctx.fillStyle = i < lit ? pal.multOn : pal.off;
      ctx.beginPath();
      ctx.arc(22 + i * 16, 22, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const full = gauge === GAUGE_MAX;
    for (let i = 0; i < GAUGE_MAX; i++) {
      const x = CANVAS_WIDTH - 22 - (GAUGE_MAX - i) * 20 + 4;
      ctx.save();
      if (full) glow(pal.gaugeOn, pal.glow.gaugeFull);
      ctx.fillStyle = i < gauge ? pal.gaugeOn : pal.off;
      ctx.fillRect(x, 18, 16, 8);
      ctx.restore();
    }
  }

  function draw() {
    if (!ctx) return;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawStars();
    if (phase === "idle") {
      drawShip(pal.ship);
      return;
    }
    for (const p of scrap) drawScrap(p);
    for (const a of asteroids) drawAsteroid(a);
    ctx.save();
    glow(pal.shot, pal.glow.shot);
    ctx.fillStyle = pal.shot;
    for (const shot of shots) ctx.fillRect(shot.x - 2, shot.y, 4, SHOT_LENGTH);
    ctx.restore();
    drawShield();
    drawPlayerShip();
    drawIndicators();
  }

  // --- Entrada: teclado y cruceta ---

  function onKeyDown(e: KeyboardEvent) {
    if (!isActive()) return;
    if (PREVENT_KEYS.includes(e.code)) e.preventDefault();
    if (e.timeStamp <= ignoreKeysBefore) return;
    if (e.code === "KeyX") {
      if (!e.repeat) activateShield();
      return;
    }
    if (HELD_KEYS.has(e.code)) keys.add(e.code);
  }

  function onKeyUp(e: KeyboardEvent) {
    keys.delete(e.code);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearHeld);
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
      clearHeld();
    },
    resume() {
      paused = false;
      // El tiempo en pausa nunca se simula, y la tecla que reanuda no juega.
      lastTime = null;
      ignoreKeysBefore = performance.now();
    },
    press(input: EngineInput) {
      if (input === "b") activateShield();
    },
    hold(input: EngineInput, down: boolean) {
      if (!down) {
        touchHeld.delete(input);
        return;
      }
      if (isActive() && input !== "b") touchHeld.add(input);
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

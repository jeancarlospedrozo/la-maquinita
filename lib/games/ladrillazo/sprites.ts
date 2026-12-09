// Sprites de Ladrillazo, portados de references/arkanoid/assets/spritesheet.js.
// Sin estado de módulo: la hoja se carga con loadSpritesheet() y se pasa a las funciones de dibujo.
//
// Ojo: las claves de color no coinciden con el dibujo (cyan es verde azulado, green es azul,
// magenta es morado, hotpink es naranja), y gray explota con la fila roja, como en el original.

import type { SheetTreatment } from "./skins";

export type SpriteRect = { sx: number; sy: number; sw: number; sh: number };

export const SPRITES = {
  paddle: { sx: 32, sy: 112, sw: 162, sh: 14 },
  ball: { sx: 32, sy: 32, sw: 16, sh: 16 },
  blocks: {
    gray: { sx: 32, sy: 288, sw: 32, sh: 16 },
    red: { sx: 32, sy: 176, sw: 32, sh: 16 },
    yellow: { sx: 32, sy: 240, sw: 32, sh: 16 },
    cyan: { sx: 32, sy: 192, sw: 32, sh: 16 },
    magenta: { sx: 32, sy: 224, sw: 32, sh: 16 },
    hotpink: { sx: 32, sy: 256, sw: 32, sh: 16 },
    green: { sx: 32, sy: 208, sw: 32, sh: 16 },
  },
} satisfies {
  paddle: SpriteRect;
  ball: SpriteRect;
  blocks: Record<string, SpriteRect>;
};

export type SpriteBlockColor = keyof typeof SPRITES.blocks;
export type SpriteName = "paddle" | "ball" | `block_${SpriteBlockColor}`;

/** 4 fotogramas de 32×16 por fila, empezando en x = 256. */
const explosionRow = (sy: number): SpriteRect[] =>
  [256, 288, 320, 352].map((sx) => ({ sx, sy, sw: 32, sh: 16 }));

export const EXPLOSION_FRAMES: Record<SpriteBlockColor, SpriteRect[]> = {
  red: explosionRow(176),
  cyan: explosionRow(192),
  green: explosionRow(208),
  magenta: explosionRow(224),
  yellow: explosionRow(240),
  hotpink: explosionRow(256),
  gray: explosionRow(176),
};

/** Duración de la explosión de un bloque, en ms. */
export const EXPLOSION_DURATION = 150;

export type Spritesheet = HTMLCanvasElement;

/** Carga la hoja de sprites y la copia a un canvas fuera de pantalla. */
export async function loadSpritesheet(url: string): Promise<Spritesheet> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const sheet = document.createElement("canvas");
  sheet.width = img.naturalWidth;
  sheet.height = img.naturalHeight;
  sheet.getContext("2d")?.drawImage(img, 0, 0);
  return sheet;
}

/** "#RRGGBB" → [r, g, b]. */
function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Umbrales de luminancia (0–255) entre los 4 tonos de "quantize", medidos en la hoja: contornos
 * (< 40) en el primero, cuerpos de los ladrillos (≈ 72–154) en los centrales y la plata de la
 * pelota y la paleta (mediana ≈ 187) en el último.
 */
const QUANTIZE_THRESHOLDS = [40, 100, 170];

/**
 * Copia de la hoja con el tratamiento de un aspecto, hecha una sola vez (sin coste por fotograma).
 * Solo cambia los píxeles opacos y conserva su transparencia. Puede lanzar si el navegador no deja
 * leer los píxeles: quien la llama usa entonces la hoja original.
 */
export function deriveSheet(
  original: Spritesheet,
  treatment: SheetTreatment,
): Spritesheet {
  if (treatment.kind === "original") return original;
  const copy = document.createElement("canvas");
  copy.width = original.width;
  copy.height = original.height;
  const ctx = copy.getContext("2d");
  if (!ctx) throw new Error("sin contexto 2d");
  ctx.drawImage(original, 0, 0);
  const image = ctx.getImageData(0, 0, copy.width, copy.height);
  const d = image.data;
  const shades =
    treatment.kind === "quantize" ? treatment.shades.map(hexToRgb) : [];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (treatment.kind === "quantize") {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      let k = 0;
      while (k < QUANTIZE_THRESHOLDS.length && lum >= QUANTIZE_THRESHOLDS[k])
        k++;
      [d[i], d[i + 1], d[i + 2]] = shades[k];
    } else {
      // RGB → HSL, multiplica saturación y luminosidad, y vuelve a RGB.
      const rn = r / 255;
      const gn = g / 255;
      const bn = b / 255;
      const max = Math.max(rn, gn, bn);
      const min = Math.min(rn, gn, bn);
      let h = 0;
      let sat = 0;
      let l = (max + min) / 2;
      if (max !== min) {
        const delta = max - min;
        sat = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
        if (max === rn) h = (gn - bn) / delta + (gn < bn ? 6 : 0);
        else if (max === gn) h = (bn - rn) / delta + 2;
        else h = (rn - gn) / delta + 4;
        h /= 6;
      }
      sat = Math.min(1, sat * treatment.sat);
      l = Math.min(1, l * treatment.light);
      const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat;
      const p = 2 * l - q;
      const channel = (t: number) => {
        const tt = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
        if (tt < 1 / 6) return p + (q - p) * 6 * tt;
        if (tt < 1 / 2) return q;
        if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
        return p;
      };
      d[i] = Math.round(channel(h + 1 / 3) * 255);
      d[i + 1] = Math.round(channel(h) * 255);
      d[i + 2] = Math.round(channel(h - 1 / 3) * 255);
    }
  }
  if (treatment.kind === "boost") {
    for (const [color, tint] of Object.entries(treatment.tints)) {
      const rgb = hexToRgb(tint);
      const key = color as SpriteBlockColor;
      for (const rect of [SPRITES.blocks[key], ...EXPLOSION_FRAMES[key]])
        tintRect(d, copy.width, rect, rgb);
    }
  }
  ctx.putImageData(image, 0, 0);
  return copy;
}

/**
 * Tiñe un rectángulo de la hoja hacia `rgb` conservando el sombreado: cada píxel opaco toma el
 * tinte escalado por su luminancia relativa a la más clara del rectángulo.
 */
function tintRect(
  d: Uint8ClampedArray,
  width: number,
  rect: SpriteRect,
  rgb: [number, number, number],
) {
  const lum = (i: number) =>
    0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  let max = 1;
  for (let y = rect.sy; y < rect.sy + rect.sh; y++)
    for (let x = rect.sx; x < rect.sx + rect.sw; x++) {
      const i = (y * width + x) * 4;
      if (d[i + 3] > 0) max = Math.max(max, lum(i));
    }
  for (let y = rect.sy; y < rect.sy + rect.sh; y++)
    for (let x = rect.sx; x < rect.sx + rect.sw; x++) {
      const i = (y * width + x) * 4;
      if (d[i + 3] === 0) continue;
      const f = Math.min(1, 0.3 + 0.8 * (lum(i) / max));
      d[i] = rgb[0] * f;
      d[i + 1] = rgb[1] * f;
      d[i + 2] = rgb[2] * f;
    }
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  sheet: Spritesheet,
  frame: SpriteRect,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.drawImage(sheet, frame.sx, frame.sy, frame.sw, frame.sh, x, y, w, h);
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sheet: Spritesheet,
  name: SpriteName,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const rect = name.startsWith("block_")
    ? SPRITES.blocks[name.slice(6) as SpriteBlockColor]
    : SPRITES[name as "paddle" | "ball"];
  drawFrame(ctx, sheet, rect, x, y, w, h);
}

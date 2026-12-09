"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { SkinKey } from "@/lib/games/engine";

// Aspecto elegido por juego, guardado en este navegador (como los favoritos).
// Contrato: specs/008-game-skins/contracts/skins.md

export type { SkinKey };

/** Aspectos en el orden del selector. */
export const SKINS = [
  "clasico",
  "neon",
  "retro",
] as const satisfies readonly SkinKey[];

export const DEFAULT_SKIN: SkinKey = "clasico";

export const SKIN_LABELS: Record<SkinKey, string> = {
  clasico: "Clásico",
  neon: "Neón",
  retro: "Retro",
};

export function isSkinKey(v: unknown): v is SkinKey {
  return typeof v === "string" && (SKINS as readonly string[]).includes(v);
}

const KEY = "lm-skins";
const listeners = new Set<() => void>();
let cache: Record<string, SkinKey> | null = null;

/** Lee el mapa juego → aspecto. Lo ilegible o desconocido se ignora. */
function read(): Record<string, SkinKey> {
  if (cache) return cache;
  const next: Record<string, SkinKey> = {};
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      for (const [slug, skin] of Object.entries(parsed)) {
        if (isSkinKey(skin)) next[slug] = skin;
      }
    }
  } catch {}
  cache = next;
  return cache;
}

function write(slug: string, skin: SkinKey) {
  cache = { ...read(), [slug]: skin };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/**
 * Aspecto del juego `slug` y su setter. En el servidor (y en la hidratación) es siempre
 * "clasico"; el valor guardado llega en el navegador.
 */
export function useSkin(slug: string): [SkinKey, (skin: SkinKey) => void] {
  const skin = useSyncExternalStore(
    subscribe,
    () => read()[slug] ?? DEFAULT_SKIN,
    () => DEFAULT_SKIN,
  );
  const set = useCallback((next: SkinKey) => write(slug, next), [slug]);
  return [skin, set];
}

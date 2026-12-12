"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type {
  EngineEvents,
  EngineHandle,
  EngineInput,
  EngineKey,
  EnginePhase,
  EngineStats,
  SkinKey,
} from "@/lib/games/engine";
import LadrillazoNotice from "./LadrillazoNotice";

/**
 * Motores reales disponibles para la pantalla de juego. Cada uno se carga solo en el navegador y
 * solo en la pantalla de su juego, y declara la forma de su pantalla, sus marcadores, si tiene
 * sonido, su cruceta táctil y sus avisos.
 * Contrato: specs/008-game-skins/contracts/skins.md (v2.2)
 */

export type { EngineKey };

export type EngineCanvasProps = {
  events: EngineEvents;
  /** Aspecto con el que se crea el motor; al cambiar, el lienzo llama a `setSkin`. */
  skin: SkinKey;
  onHandle(handle: EngineHandle | null): void;
};

export type EngineNoticeProps = {
  phase: EnginePhase;
  stats: EngineStats;
  onPress(input: EngineInput): void;
};

export type EngineDef = {
  Canvas: ComponentType<EngineCanvasProps>;
  /** Línea de créditos bajo el área de juego. */
  credit?: string;
  /** Forma de la pantalla en móvil; en escritorio siempre es 4:3. */
  mobileAspect: "4/3" | "3/4";
  /** Marcadores del HUD tras la puntuación, en orden. */
  stats: ("lives" | "lines" | "level")[];
  /** Sin sonido, la cabina oculta el botón "Sonido". */
  sound: boolean;
  /** Botones visibles de la cruceta y cómo envían la entrada. */
  touch: Partial<Record<EngineInput, "hold" | "press">>;
  /** Etiqueta accesible del botón A. */
  aLabel: string;
  /** Avisos sobre el juego mientras se juega. */
  Notice?: ComponentType<EngineNoticeProps>;
};

export const engines: Record<EngineKey, EngineDef> = {
  ladrillazo: {
    Canvas: dynamic(() => import("./LadrillazoCanvas"), { ssr: false }),
    credit: "Gráficos: Petraheim",
    mobileAspect: "4/3",
    stats: ["lives", "level"],
    sound: true,
    touch: { left: "hold", right: "hold", a: "press" },
    aLabel: "A · lanzar",
    Notice: LadrillazoNotice,
  },
  "bloques-bravos": {
    Canvas: dynamic(() => import("./BloquesBravosCanvas"), { ssr: false }),
    mobileAspect: "3/4",
    stats: ["lines", "level"],
    sound: false,
    touch: {
      left: "hold",
      right: "hold",
      up: "press",
      down: "hold",
      a: "press",
    },
    aLabel: "A · caída instantánea",
  },
  "la-culebrita": {
    Canvas: dynamic(() => import("./LaCulebritaCanvas"), { ssr: false }),
    mobileAspect: "4/3",
    stats: ["level"],
    sound: false,
    touch: {
      up: "press",
      down: "press",
      left: "press",
      right: "press",
      a: "hold",
    },
    aLabel: "A · acelerar",
  },
  "cometa-loca": {
    Canvas: dynamic(() => import("./CometaLocaCanvas"), { ssr: false }),
    mobileAspect: "4/3",
    stats: ["lives", "level"],
    sound: false,
    touch: {
      up: "hold",
      down: "hold",
      left: "hold",
      right: "hold",
      a: "hold",
      b: "press",
    },
    aLabel: "A · disparar",
  },
  "salto-pixel": {
    Canvas: dynamic(() => import("./SaltoPixelCanvas"), { ssr: false }),
    mobileAspect: "3/4",
    stats: ["lives", "level"],
    sound: false,
    touch: { left: "hold", right: "hold", a: "press" },
    aLabel: "A · salto extra",
  },
};

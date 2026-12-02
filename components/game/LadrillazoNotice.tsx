"use client";

import { Blink } from "@/components/ui";
import type { EngineNoticeProps } from "./engines";

/** Avisos intermedios de Ladrillazo, con el estilo del portal (el motor no dibuja texto). */
export default function LadrillazoNotice({
  phase,
  stats,
  onPress,
}: EngineNoticeProps) {
  if (phase === "serving")
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-[22%] flex justify-center px-4 text-center">
        <Blink className="font-pixel text-xs text-gold lg:text-lg">
          <span className="lg:hidden">TOCA O PULSA A PARA LANZAR</span>
          <span className="hidden lg:inline">
            PULSA ESPACIO O HAZ CLIC PARA LANZAR
          </span>
        </Blink>
      </div>
    );
  if (phase === "levelComplete")
    return (
      // Sin foco de teclado: Espacio lo gestiona solo el motor, así una pulsación
      // nunca continúa y lanza a la vez.
      <button
        type="button"
        tabIndex={-1}
        onClick={() => onPress("a")}
        className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-deep/60 px-4 text-center"
      >
        <span className="lm-neon-pink font-pixel text-2xl leading-none lg:text-[44px]">
          NIVEL {stats.level ?? 1} COMPLETADO
        </span>
        <Blink className="font-pixel text-xs text-gold lg:text-base">
          <span className="lg:hidden">Toca o pulsa A para continuar</span>
          <span className="hidden lg:inline">
            Pulsa Espacio o haz clic para continuar
          </span>
        </Blink>
      </button>
    );
  return null;
}

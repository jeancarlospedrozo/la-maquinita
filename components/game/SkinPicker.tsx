"use client";

import { useRef } from "react";
import { SKIN_LABELS, SKINS, type SkinKey } from "@/lib/skin";

/**
 * Selector de aspecto del juego (Clásico / Neón / Retro). Es un grupo de opciones: las flechas
 * mueven la selección y solo la opción activa entra en el orden de tabulación. La pantalla de
 * juego ignora Intro y Espacio dentro de él (`data-skin-picker`), así elegir nunca empieza
 * una partida.
 */
export function SkinPicker({
  value,
  onChange,
  className = "",
}: {
  value: SkinKey;
  onChange: (skin: SkinKey) => void;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (from: number, step: number) => {
    const i = (from + step + SKINS.length) % SKINS.length;
    onChange(SKINS[i]);
    refs.current[i]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label="Aspecto"
      data-skin-picker
      className={`flex gap-1 rounded bg-deep/80 p-1 font-mono text-[11px] lg:text-sm ${className}`}
    >
      {SKINS.map((skin, i) => {
        const on = skin === value;
        return (
          <button
            key={skin}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(skin)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                move(i, 1);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                move(i, -1);
              }
            }}
            className={`rounded-[3px] px-2.5 py-1 text-center transition-colors lg:py-1.5 ${
              on ? "bg-line text-cyan" : "text-muted hover:text-text"
            }`}
          >
            {SKIN_LABELS[skin]}
          </button>
        );
      })}
    </div>
  );
}

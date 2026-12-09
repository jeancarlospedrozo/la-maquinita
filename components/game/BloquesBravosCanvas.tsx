"use client";

import { useEffect, useRef } from "react";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createBloquesBravosEngine,
} from "@/lib/games/bloques-bravos";
import type { EngineHandle } from "@/lib/games/engine";
import type { EngineCanvasProps } from "./engines";

/** Monta el motor de Bloques Bravos en un canvas de 450×600 escalado por CSS. */
export default function BloquesBravosCanvas({
  events,
  onHandle,
  skin,
}: EngineCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Los callbacks se leen a través de refs para crear el motor una sola vez.
  const eventsRef = useRef(events);
  const onHandleRef = useRef(onHandle);
  const skinRef = useRef(skin);
  const handleRef = useRef<EngineHandle | null>(null);
  useEffect(() => {
    eventsRef.current = events;
    onHandleRef.current = onHandle;
  });

  // El aspecto se cambia sin volver a crear el motor (contrato v2.2).
  useEffect(() => {
    skinRef.current = skin;
    handleRef.current?.setSkin(skin);
  }, [skin]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const proxy: EngineCanvasProps["events"] = {
      onProgress: (l, t) => eventsRef.current.onProgress(l, t),
      onReady: () => eventsRef.current.onReady(),
      onError: (r) => eventsRef.current.onError(r),
      onStats: (s) => eventsRef.current.onStats(s),
      onPhase: (p) => eventsRef.current.onPhase(p),
      onEnd: (r) => eventsRef.current.onEnd(r),
    };
    const handle = createBloquesBravosEngine(canvas, proxy, {
      skin: skinRef.current,
    });
    handleRef.current = handle;
    onHandleRef.current(handle);
    return () => {
      handle.destroy();
      handleRef.current = null;
      onHandleRef.current(null);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      aria-label="Juego Bloques Bravos"
      className="block size-full bg-black object-contain"
    />
  );
}

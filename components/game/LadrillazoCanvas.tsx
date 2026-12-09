"use client";

import { useEffect, useRef } from "react";
import { createLadrillazoEngine } from "@/lib/games/ladrillazo";
import type { EngineHandle } from "@/lib/games/engine";
import type { EngineCanvasProps } from "./engines";

/** Monta el motor de Ladrillazo en un canvas de 800×600 escalado por CSS. */
export default function LadrillazoCanvas({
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
    const handle = createLadrillazoEngine(canvas, proxy, {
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
      width={800}
      height={600}
      aria-label="Juego Ladrillazo"
      className="block size-full bg-black object-contain [image-rendering:pixelated]"
    />
  );
}

"use client";

import { useEffect, useRef } from "react";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createLaCulebritaEngine,
} from "@/lib/games/la-culebrita";
import type { EngineCanvasProps } from "./engines";

/** Monta el motor de La Culebrita en un canvas de 800×600 escalado por CSS. */
export default function LaCulebritaCanvas({
  events,
  onHandle,
}: EngineCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Los callbacks se leen a través de refs para crear el motor una sola vez.
  const eventsRef = useRef(events);
  const onHandleRef = useRef(onHandle);
  useEffect(() => {
    eventsRef.current = events;
    onHandleRef.current = onHandle;
  });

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
    const handle = createLaCulebritaEngine(canvas, proxy);
    onHandleRef.current(handle);
    return () => {
      handle.destroy();
      onHandleRef.current(null);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      aria-label="Juego La Culebrita"
      className="block size-full bg-black object-contain [image-rendering:pixelated]"
    />
  );
}

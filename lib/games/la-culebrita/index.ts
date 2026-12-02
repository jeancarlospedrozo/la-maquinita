// API pública del motor de La Culebrita.
// Contrato: specs/006-la-culebrita-integration/contracts/engine.md

export type {
  EngineEvents,
  EngineHandle,
  EngineInput,
  EnginePhase,
  EngineStats,
} from "../engine";

export { CANVAS_HEIGHT, CANVAS_WIDTH } from "./rules";
export { createLaCulebritaEngine } from "./engine";

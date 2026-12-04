// API pública del motor de Cometa Loca.
// Contrato: specs/006-la-culebrita-integration/contracts/engine.md (v2.1) y
// specs/007-cometa-loca-integration/contracts/engine-entry.md

export type {
  EngineEvents,
  EngineHandle,
  EngineInput,
  EnginePhase,
  EngineStats,
} from "../engine";

export { CANVAS_HEIGHT, CANVAS_WIDTH } from "./rules";
export { createCometaLocaEngine } from "./engine";

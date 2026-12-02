// API pública del motor de Bloques Bravos.
// Contrato: specs/005-bloques-bravos-integration/contracts/engine.md

export type {
  EngineEvents,
  EngineHandle,
  EngineInput,
  EnginePhase,
  EngineStats,
} from "../engine";

export {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createBloquesBravosEngine,
} from "./engine";

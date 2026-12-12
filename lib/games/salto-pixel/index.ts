// API pública del motor de Salto Pixel.
// Contrato: specs/006-la-culebrita-integration/contracts/engine.md (v2.1),
// specs/008-game-skins/contracts/skins.md (v2.2) y
// specs/009-salto-pixel-integration/contracts/engine-entry.md

export type {
  EngineEvents,
  EngineHandle,
  EngineInput,
  EngineOptions,
  EnginePhase,
  EngineStats,
  SkinKey,
} from "../engine";
export { CANVAS_HEIGHT, CANVAS_WIDTH } from "./rules";
export { createSaltoPixelEngine } from "./engine";

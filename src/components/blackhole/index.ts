export type { BlackHoleConfig, BlackHoleConfigInput } from "./config";
export {
  DEFAULT_BLACK_HOLE_CONFIG,
  resolveConfig,
  adaptiveParticleCount,
  adaptivePixelRatio,
} from "./config";
export { BlackHoleScene } from "./BlackHoleScene";
export { AccretionDisk } from "./AccretionDisk";
export { EventHorizon, PhotonRing, LensingShell } from "./EventHorizon";
export { generateAccretionDisk } from "./geometry";
export { disposeObject3D, disposeMaterial } from "./dispose";
export { useMouseOnPlane } from "./useMouseOnPlane";

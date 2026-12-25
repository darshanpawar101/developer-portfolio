export type {
  BlackHoleConfig,
  BlackHoleConfigInput,
  QualityTier,
  QualityPreset,
  Framing,
} from "./config";
export {
  DEFAULT_BLACK_HOLE_CONFIG,
  QUALITY_PRESETS,
  resolveConfig,
  resolveQualityTier,
  resolveFraming,
  readDeviceProfile,
  flowCrossfadeInto,
} from "./config";
export { BlackHoleScene } from "./BlackHoleScene";
export { BlackHoleCore } from "./BlackHoleCore";
export { DustField } from "./DustField";
export { generateDust } from "./geometry";
export { disposeObject3D, disposeMaterial } from "./dispose";
export { useMouseOnPlane } from "./useMouseOnPlane";

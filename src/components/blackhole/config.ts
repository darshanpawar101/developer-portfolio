/**
 * Black hole background — configuration types & defaults.
 */

export type BlackHoleConfig = {
  /** Event horizon sphere radius */
  blackHoleRadius: number;
  eventHorizonRadius: number;
  photonRingRadius: number;
  photonRingWidth: number;

  diskInnerRadius: number;
  diskOuterRadius: number;
  diskRadius: number;

  spiralArmCount: number;
  /** Logarithmic spiral winding tightness */
  windingFactor: number;
  /** Radial expansion of spiral θ → r mapping */
  radialExpansion: number;
  /** Angular separation noise between arms */
  armSeparation: number;
  /** Density falloff exponent with radius */
  densityFalloff: number;

  particleCount: number;
  particleSize: number;
  particleLifetime: number;

  orbitalSpeed: number;
  animationSpeed: number;
  /** Seconds for the first-load spiral birth (0 = skip) */
  introDuration: number;
  turbulenceStrength: number;
  noiseFrequency: number;
  noiseScale: number;
  gravitationalStrength: number;
  gravitationalDistortion: number;
  glowIntensity: number;
  /** How strongly mouse deflects disk particles */
  mouseInfluence: number;

  cameraDistance: number;
  fieldOfView: number;
  cameraElevation: number;
  pixelRatioLimit: number;

  /** Deterministic seed for particle generation */
  seed: number;

  /** Theme: 0 dark, 1 light */
  themeMode: number;
};

export const DEFAULT_BLACK_HOLE_CONFIG: BlackHoleConfig = {
  // Larger silhouette — reads closer to camera like the galaxy core
  blackHoleRadius: 2.4,
  eventHorizonRadius: 2.4,
  photonRingRadius: 2.85,
  photonRingWidth: 0.045,

  diskInnerRadius: 3.1,
  diskOuterRadius: 16.0,
  diskRadius: 16.0,

  spiralArmCount: 5,
  windingFactor: 0.72,
  radialExpansion: 1.15,
  armSeparation: 0.18,
  densityFalloff: 1.85,

  particleCount: 48000,
  particleSize: 1.15,
  particleLifetime: 14.0,

  orbitalSpeed: 1.35,
  animationSpeed: 1.0,
  introDuration: 2.85,
  turbulenceStrength: 0.42,
  noiseFrequency: 1.55,
  noiseScale: 0.9,
  gravitationalStrength: 1.35,
  gravitationalDistortion: 1.4,
  glowIntensity: 1.45,
  mouseInfluence: 1.0,

  // Match ParticleBackground framing ~[10, 3, 10]
  cameraDistance: 14.5,
  fieldOfView: 45,
  cameraElevation: 3.0,
  pixelRatioLimit: 1.5,

  seed: 42,
  themeMode: 0,
};

export type BlackHoleConfigInput = Partial<BlackHoleConfig>;

export function resolveConfig(input?: BlackHoleConfigInput): BlackHoleConfig {
  return { ...DEFAULT_BLACK_HOLE_CONFIG, ...input };
}

/** Adaptive particle count from device capability */
export function adaptiveParticleCount(requested: number): number {
  if (typeof navigator === "undefined") return Math.min(requested, 28000);

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  const mem = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 4;
  const mobile =
    typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches;

  if (mobile || mem <= 2) return Math.min(requested, 14000);
  if (mem <= 4 || cores <= 4) return Math.min(requested, 24000);
  if (mem <= 8) return Math.min(requested, 38000);
  return requested;
}

export function adaptivePixelRatio(limit: number): [number, number] {
  if (typeof navigator === "undefined") return [1, limit];
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = nav.deviceMemory ?? 8;
  if (mem <= 4) return [1, 1];
  return [1, limit];
}

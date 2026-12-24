/**
 * Black hole background — configuration types, quality tiers and responsive framing.
 *
 * Scene units are Schwarzschild radii: the event horizon has radius 1,
 * the photon sphere 1.5 and the innermost stable orbit (ISCO) 3.
 */

/**
 * Schwarzschild geometry in scene units, where rs = 2GM/c² = 1 and so GM/c² = 0.5.
 * The shaders read these values, so capture, shadow size, lensing, orbital
 * speed, redshift and the photon ring all come from the same model.
 */
export const SCHWARZSCHILD = {
  /** GM/c² */
  mass: 0.5,
  /** Event horizon, 2M */
  horizonRadius: 1,
  /** Unstable circular photon orbit, 3M */
  photonSphereRadius: 1.5,
  /** Innermost stable circular orbit, 6M */
  iscoRadius: 3,
  /** Rays with a smaller impact parameter are captured: 3√3 M */
  criticalImpact: (3 * Math.sqrt(3)) / 2,
} as const;

export type BlackHoleConfig = {
  /** Inner edge of the accretion disk (ISCO) */
  diskInnerRadius: number;
  diskOuterRadius: number;
  /** Faint outer ringlets and disk dust extend out to this radius */
  ringOuterRadius: number;
  /** Rays are integrated only inside this sphere; outside, weak-field deflection is analytic */
  boundRadius: number;

  /** Animation time scale for the Keplerian pattern speed: ω = orbitalSpeed · r^-1.5 */
  orbitalSpeed: number;
  animationSpeed: number;
  /** Seconds for the first-load clockwise spin-up and disk reveal (0 = skip) */
  introDuration: number;
  glowIntensity: number;
  exposure: number;
  particleSize: number;
  /** How strongly the cursor pushes dust particles */
  mouseInfluence: number;
  /** Scales the pointer-driven camera parallax */
  parallaxStrength: number;

  cameraDistance: number;
  /** Radians above the disk plane */
  cameraElevation: number;
  cameraAzimuth: number;
  /** Radians around the view axis — gives the disk its diagonal */
  cameraRoll: number;
  fieldOfView: number;

  /** Deterministic seed for dust generation */
  seed: number;
  /** Theme: 0 dark, 1 light */
  themeMode: number;
};

export const DEFAULT_BLACK_HOLE_CONFIG: BlackHoleConfig = {
  diskInnerRadius: SCHWARZSCHILD.iscoRadius,
  diskOuterRadius: 12.0,
  ringOuterRadius: 19.5,
  boundRadius: 21.0,

  orbitalSpeed: 5.2,
  animationSpeed: 1.0,
  introDuration: 3.6,
  glowIntensity: 1.0,
  exposure: 1.15,
  particleSize: 1.0,
  mouseInfluence: 1.0,
  parallaxStrength: 1.0,

  cameraDistance: 31,
  cameraElevation: 0.15,
  cameraAzimuth: 0.0,
  cameraRoll: -0.14,
  fieldOfView: 40,

  seed: 42,
  themeMode: 0,
};

export type BlackHoleConfigInput = Partial<BlackHoleConfig>;

export function resolveConfig(input?: BlackHoleConfigInput): BlackHoleConfig {
  return { ...DEFAULT_BLACK_HOLE_CONFIG, ...input };
}

/* ── Quality tiers ─────────────────────────────────────────────────────── */

export type QualityTier = "high" | "medium" | "low";

export type QualityPreset = {
  /** Geodesic integration steps per pixel */
  maxSteps: number;
  /** fbm octaves for disk filaments */
  noiseOctaves: number;
  diskDustCount: number;
  haloDustCount: number;
  pixelRatioLimit: number;
  /** Floor for the adaptive resolution step-down */
  minPixelRatio: number;
  /** Dark-theme HDR bloom: number of downsample levels (0 disables the chain) */
  bloomMips: number;
  /** How strongly the bloom is added back during compositing */
  bloomStrength: number;
};

export const QUALITY_PRESETS: Record<QualityTier, QualityPreset> = {
  high: {
    maxSteps: 110,
    noiseOctaves: 4,
    diskDustCount: 7000,
    haloDustCount: 2600,
    pixelRatioLimit: 1.5,
    minPixelRatio: 0.75,
    bloomMips: 6,
    // Applied after dividing by the level count, so tiers stay equally bright
    bloomStrength: 1.15,
  },
  medium: {
    maxSteps: 84,
    noiseOctaves: 3,
    diskDustCount: 4200,
    haloDustCount: 1600,
    pixelRatioLimit: 1.25,
    minPixelRatio: 0.7,
    bloomMips: 5,
    bloomStrength: 1.15,
  },
  low: {
    maxSteps: 64,
    noiseOctaves: 2,
    diskDustCount: 2000,
    haloDustCount: 800,
    pixelRatioLimit: 1.0,
    minPixelRatio: 0.6,
    bloomMips: 4,
    bloomStrength: 1.15,
  },
};

export type DeviceProfile = {
  width: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
};

export function resolveQualityTier({
  width,
  deviceMemory = 8,
  hardwareConcurrency = 8,
}: DeviceProfile): QualityTier {
  if (width < 768 || deviceMemory <= 2) return "low";
  if (width < 1024 || deviceMemory <= 4 || hardwareConcurrency <= 4) return "medium";
  return "high";
}

export function readDeviceProfile(): DeviceProfile {
  if (typeof window === "undefined") return { width: 1280 };
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    width: window.innerWidth,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
  };
}

/* ── Responsive framing ────────────────────────────────────────────────── */

export type Framing = {
  /** Horizontal shift of the hole in NDC (-1…1, positive = right) */
  offsetX: number;
  /** Vertical shift of the hole in NDC (positive = up) */
  offsetY: number;
  /** Multiplies camera distance — larger = smaller hole */
  distanceScale: number;
  /** Overall opacity while the hero is in view */
  baseFade: number;
};

/**
 * The hole is horizontally centred at every width.
 * Desktop: full size in the middle of the hero.
 * Compact desktop, tablet and mobile: the copy fills more of the viewport, so the
 * hole is smaller, lifted toward the top and dimmed behind the text.
 */
export function resolveFraming(width: number, height: number): Framing {
  const aspect = width / Math.max(height, 1);
  // Portrait screens see far less of the wide disk horizontally
  const portraitPullBack = aspect < 1 ? (1 - aspect) * 0.9 : 0;

  if (width >= 1280) {
    return { offsetX: 0.0, offsetY: 0.0, distanceScale: 1.0, baseFade: 1.0 };
  }
  // Compact desktop: the heading still spans most of the width, so lift and shrink the hole
  if (width >= 1024) {
    return { offsetX: 0.0, offsetY: 0.34, distanceScale: 1.62, baseFade: 0.7 };
  }
  if (width >= 640) {
    return {
      offsetX: 0.0,
      offsetY: 0.6,
      distanceScale: 1.62 + portraitPullBack,
      baseFade: 0.4,
    };
  }
  return {
    offsetX: 0.0,
    offsetY: 0.68,
    distanceScale: 1.78 + portraitPullBack,
    baseFade: 0.34,
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Orbital rate multiplier during the first-load intro: eases from rest up to
 * full forward (clockwise) speed and never reverses.
 *
 * @param intro eased intro progress, 0…1
 */
export function introSpinRate(intro: number): number {
  return smoothstep(0, 1, intro);
}

/**
 * Overall scene opacity for a given scroll depth. Starts at the responsive
 * baseFade in the hero and eases down to half as the hero scrolls away, so the
 * bright bloom never competes with the content below.
 *
 * @param heroProgress scroll distance past the hero, in viewport heights
 */
export function scrollFade(baseFade: number, heroProgress: number): number {
  return baseFade * (1 - 0.5 * smoothstep(0.3, 1.1, heroProgress));
}

/**
 * Light-theme horizon opacity. Stays fully opaque in the hero at every width,
 * then eases to 0.25 as the hero scrolls away so dark text stays legible.
 * Independent of the responsive baseFade, which only dims the ink.
 *
 * @param heroProgress scroll distance past the hero, in viewport heights
 */
export function shadowFade(heroProgress: number): number {
  return 1 - 0.75 * smoothstep(0.3, 1.1, heroProgress);
}

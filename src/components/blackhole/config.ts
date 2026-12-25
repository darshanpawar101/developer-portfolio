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

/**
 * Seconds before the Keplerian-sheared noise is re-seeded. Shear winds the
 * pattern tighter with age, so short periods keep turbulence from collapsing
 * into concentric grooves. Two copies half a period apart crossfade seamlessly.
 */
export const FLOW_PERIODS = {
  disk: 8.0,
  stream: 11.0,
} as const;

/**
 * Crossfade state for two half-period-offset copies of a sheared flow field.
 * Returns [age1, age2, weight1, varianceNorm]: each copy's weight is zero at the
 * instant its age wraps to 0, so the reset is never visible, and varianceNorm
 * keeps the blended noise contrast constant.
 */
export function flowCrossfade(
  spinTime: number,
  period: number
): [number, number, number, number] {
  const out: [number, number, number, number] = [0, 0, 0, 1];
  flowCrossfadeInto(out, spinTime, period);
  return out;
}

/** Writes crossfade state into an existing 4-slot target to avoid per-frame allocations. */
export function flowCrossfadeInto(
  out: { [index: number]: number },
  spinTime: number,
  period: number
): void {
  const s = spinTime / period;
  const f1 = s - Math.floor(s);
  const f2 = s + 0.5 - Math.floor(s + 0.5);
  const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * f1);
  const denom = Math.max(w * w + (1 - w) * (1 - w), 1e-4);
  out[0] = f1;
  out[1] = f2;
  out[2] = w;
  out[3] = 1 / Math.sqrt(denom);
}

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
  exposure: 1.12,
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
  /** Resolution multiplier for the base bloom mip relative to half-res (0.5–1.0) */
  bloomScale: number;
  /** How strongly the bloom is added back during compositing */
  bloomStrength: number;
  /** Floor for adaptive dust draw-count scaling */
  minDustScale: number;
};

export const QUALITY_PRESETS: Record<QualityTier, QualityPreset> = {
  high: {
    maxSteps: 120,
    noiseOctaves: 4,
    diskDustCount: 5200,
    haloDustCount: 2600,
    pixelRatioLimit: 1.5,
    minPixelRatio: 0.75,
    bloomMips: 6,
    bloomScale: 1.0,
    // Applied after dividing by the level count, so tiers stay equally bright
    bloomStrength: 1.12,
    minDustScale: 0.7,
  },
  medium: {
    maxSteps: 90,
    noiseOctaves: 3,
    diskDustCount: 3200,
    haloDustCount: 1600,
    pixelRatioLimit: 1.25,
    minPixelRatio: 0.7,
    bloomMips: 5,
    bloomScale: 0.75,
    bloomStrength: 1.08,
    minDustScale: 0.65,
  },
  low: {
    maxSteps: 64,
    noiseOctaves: 2,
    diskDustCount: 1500,
    haloDustCount: 800,
    pixelRatioLimit: 1.0,
    minPixelRatio: 0.6,
    bloomMips: 4,
    bloomScale: 0.5,
    bloomStrength: 1.05,
    minDustScale: 0.6,
  },
};

export type DeviceProfile = {
  width: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  /** True when the browser reports a software rasterizer (e.g. SwiftShader/llvmpipe) */
  softwareRenderer?: boolean;
  coarsePointer?: boolean;
  maxTouchPoints?: number;
};

export function resolveQualityTier({
  width,
  deviceMemory,
  hardwareConcurrency = 8,
  softwareRenderer = false,
  coarsePointer = false,
  maxTouchPoints = 0,
}: DeviceProfile): QualityTier {
  if (softwareRenderer || width < 768 || (deviceMemory !== undefined && deviceMemory <= 2)) {
    return "low";
  }

  const modestMemory = deviceMemory !== undefined && deviceMemory <= 4;
  const tabletLike = coarsePointer || maxTouchPoints > 1;
  if (width < 1024 || modestMemory || hardwareConcurrency <= 4) return "medium";
  // Wide tablets should not inherit the 120-step desktop path solely because of viewport width.
  if (tabletLike && width <= 1366) return "medium";
  // Safari-class browsers omit deviceMemory; keep capable desktops high, but not unknown touch devices.
  if (deviceMemory === undefined && tabletLike) return "medium";
  return "high";
}

export function readDeviceProfile(softwareRenderer = false): DeviceProfile {
  if (typeof window === "undefined") return { width: 1280, softwareRenderer };
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    width: window.innerWidth,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    softwareRenderer,
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    maxTouchPoints: nav.maxTouchPoints,
  };
}

/* ── Adaptive quality controller (pure state machine with hysteresis) ─── */

export type AdaptiveQualityState = {
  emaMs: number;
  windowFrames: number;
  windowTimeSec: number;
  slowWindows: number;
  fastWindows: number;
  warmupSec: number;
  cooldownSec: number;
  upgrades: number;
  bloomScale: number;
  dustScale: number;
  dpr: number;
};

export type AdaptiveQualityLimits = {
  initialDpr: number;
  minDpr: number;
  initialBloomScale: number;
  minBloomScale: number;
  initialDustScale?: number;
  minDustScale?: number;
  /** Step down when sustained average exceeds ~44 FPS budget */
  downThresholdMs?: number;
  /** Recover gradually only when well below 60 Hz budget to avoid oscillation */
  upThresholdMs?: number;
  windowSize?: number;
  maxUpgrades?: number;
  warmupSec?: number;
  cooldownSec?: number;
};

export function createAdaptiveQualityState(
  initialDpr: number,
  initialBloomScale: number,
  initialDustScale = 1
): AdaptiveQualityState {
  return {
    emaMs: 16.67,
    windowFrames: 0,
    windowTimeSec: 0,
    slowWindows: 0,
    fastWindows: 0,
    warmupSec: 0,
    cooldownSec: 0,
    upgrades: 0,
    bloomScale: initialBloomScale,
    dustScale: initialDustScale,
    dpr: initialDpr,
  };
}

/**
 * Feeds one frame delta into the adaptive quality state machine.
 * Returns updated dpr/bloomScale/dustScale when a transition triggers, else null.
 * Sheds bloom resolution first, then dust density, then DPR, and caps
 * upward recoveries so quality cannot ping-pong on borderline hardware.
 */
export function stepAdaptiveQuality(
  state: AdaptiveQualityState,
  deltaSec: number,
  limits: AdaptiveQualityLimits
): { dpr: number; bloomScale: number; dustScale: number } | null {
  // Ignore tab-resume, GC, and shader-compile hitches
  if (deltaSec <= 0 || deltaSec > 0.2) return null;

  state.warmupSec += deltaSec;
  const warmup = limits.warmupSec ?? 2.5;
  if (state.warmupSec < warmup) return null;

  if (state.cooldownSec > 0) {
    state.cooldownSec -= deltaSec;
    return null;
  }

  const dtMs = deltaSec * 1000;
  state.emaMs = state.emaMs * 0.9 + dtMs * 0.1;
  state.windowFrames += 1;
  state.windowTimeSec += deltaSec;

  const windowSize = limits.windowSize ?? 60;
  if (state.windowFrames < windowSize) return null;

  const avgMs = (state.windowTimeSec / state.windowFrames) * 1000;
  const metricMs = Math.max(avgMs, state.emaMs * 0.85 + avgMs * 0.15);
  state.windowFrames = 0;
  state.windowTimeSec = 0;

  const downMs = limits.downThresholdMs ?? 22.5;
  const upMs = limits.upThresholdMs ?? 13.5;
  const cooldown = limits.cooldownSec ?? 2.5;
  const maxUpgrades = limits.maxUpgrades ?? 2;

  if (metricMs > downMs) {
    state.slowWindows += 1;
    state.fastWindows = 0;
    if (state.slowWindows < 2) return null;
    state.slowWindows = 0;

    const minDustScale = limits.minDustScale ?? 0.6;

    // 1. First shed bloom resolution (soft, imperceptible fill-rate win)
    if (state.bloomScale > limits.minBloomScale + 0.01) {
      state.bloomScale = Math.max(
        limits.minBloomScale,
        Math.round((state.bloomScale - 0.25) * 100) / 100
      );
      state.cooldownSec = cooldown;
      return { dpr: state.dpr, bloomScale: state.bloomScale, dustScale: state.dustScale };
    }

    // 2. Then thin the dust field without regenerating buffers
    if (state.dustScale > minDustScale + 0.01) {
      state.dustScale = Math.max(
        minDustScale,
        Math.round((state.dustScale - 0.15) * 100) / 100
      );
      state.cooldownSec = cooldown;
      return { dpr: state.dpr, bloomScale: state.bloomScale, dustScale: state.dustScale };
    }

    // 3. Then step render pixel ratio down
    const nextDpr = Math.max(limits.minDpr, Math.round(state.dpr * 0.85 * 100) / 100);
    if (nextDpr < state.dpr) {
      state.dpr = nextDpr;
      state.cooldownSec = cooldown;
      return { dpr: state.dpr, bloomScale: state.bloomScale, dustScale: state.dustScale };
    }
    return null;
  }

  if (metricMs < upMs && state.upgrades < maxUpgrades) {
    state.fastWindows += 1;
    state.slowWindows = 0;
    if (state.fastWindows < 4) return null;
    state.fastWindows = 0;

    const initialDustScale = limits.initialDustScale ?? 1;

    if (state.dpr < limits.initialDpr - 0.01) {
      state.dpr = Math.min(limits.initialDpr, Math.round((state.dpr + 0.1) * 100) / 100);
      state.upgrades += 1;
      state.cooldownSec = cooldown * 1.5;
      return { dpr: state.dpr, bloomScale: state.bloomScale, dustScale: state.dustScale };
    }

    if (state.dustScale < initialDustScale - 0.01) {
      state.dustScale = Math.min(
        initialDustScale,
        Math.round((state.dustScale + 0.15) * 100) / 100
      );
      state.upgrades += 1;
      state.cooldownSec = cooldown * 1.5;
      return { dpr: state.dpr, bloomScale: state.bloomScale, dustScale: state.dustScale };
    }

    if (state.bloomScale < limits.initialBloomScale - 0.01) {
      state.bloomScale = Math.min(
        limits.initialBloomScale,
        Math.round((state.bloomScale + 0.25) * 100) / 100
      );
      state.upgrades += 1;
      state.cooldownSec = cooldown * 1.5;
      return { dpr: state.dpr, bloomScale: state.bloomScale, dustScale: state.dustScale };
    }
    return null;
  }

  state.slowWindows = 0;
  state.fastWindows = 0;
  return null;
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

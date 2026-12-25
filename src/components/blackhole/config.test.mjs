import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_BLACK_HOLE_CONFIG,
  FLOW_PERIODS,
  QUALITY_PRESETS,
  SCHWARZSCHILD,
  createAdaptiveQualityState,
  flowCrossfade,
  flowCrossfadeInto,
  introSpinRate,
  resolveConfig,
  resolveFraming,
  resolveQualityTier,
  scrollFade,
  shadowFade,
  stepAdaptiveQuality,
} from "./config.ts";

describe("SCHWARZSCHILD", () => {
  const { mass, horizonRadius, photonSphereRadius, iscoRadius, criticalImpact } = SCHWARZSCHILD;

  it("uses rs = 2GM/c² = 1 as the unit of length", () => {
    assert.equal(2 * mass, 1);
    assert.equal(horizonRadius, 2 * mass);
  });

  it("places the photon sphere at 3M and the ISCO at 6M", () => {
    assert.equal(photonSphereRadius, 3 * mass);
    assert.equal(iscoRadius, 6 * mass);
  });

  it("sizes the shadow from the critical impact parameter 3√3 M, not the horizon", () => {
    assert.ok(Math.abs(criticalImpact - 3 * Math.sqrt(3) * mass) < 1e-12);
    assert.ok(criticalImpact > photonSphereRadius);
    assert.ok(photonSphereRadius > horizonRadius);
  });

  it("starts the default accretion disk at the ISCO", () => {
    assert.equal(DEFAULT_BLACK_HOLE_CONFIG.diskInnerRadius, iscoRadius);
    assert.ok(DEFAULT_BLACK_HOLE_CONFIG.diskOuterRadius > iscoRadius);
  });
});

describe("resolveConfig", () => {
  it("returns the defaults when no override is given", () => {
    assert.deepEqual(resolveConfig(), DEFAULT_BLACK_HOLE_CONFIG);
  });

  it("overrides only the requested fields", () => {
    const config = resolveConfig({ exposure: 2, themeMode: 1 });
    assert.equal(config.exposure, 2);
    assert.equal(config.themeMode, 1);
    assert.equal(config.diskInnerRadius, DEFAULT_BLACK_HOLE_CONFIG.diskInnerRadius);
  });
});

describe("resolveQualityTier", () => {
  it("uses the low tier on narrow screens", () => {
    assert.equal(resolveQualityTier({ width: 390, deviceMemory: 8, hardwareConcurrency: 8 }), "low");
  });

  it("uses the low tier on very low memory devices", () => {
    assert.equal(resolveQualityTier({ width: 1440, deviceMemory: 2, hardwareConcurrency: 8 }), "low");
  });

  it("uses the medium tier on tablets and modest hardware", () => {
    assert.equal(resolveQualityTier({ width: 800, deviceMemory: 8, hardwareConcurrency: 8 }), "medium");
    assert.equal(resolveQualityTier({ width: 1440, deviceMemory: 4, hardwareConcurrency: 8 }), "medium");
    assert.equal(resolveQualityTier({ width: 1440, deviceMemory: 8, hardwareConcurrency: 4 }), "medium");
  });

  it("uses the high tier on capable desktops", () => {
    assert.equal(resolveQualityTier({ width: 1440, deviceMemory: 8, hardwareConcurrency: 8 }), "high");
  });

  it("keeps capable Safari-class desktops on high when deviceMemory is unavailable", () => {
    assert.equal(resolveQualityTier({ width: 1440, hardwareConcurrency: 8 }), "high");
  });

  it("does not give a wide tablet the high tier solely because of viewport width", () => {
    assert.equal(
      resolveQualityTier({
        width: 1180,
        hardwareConcurrency: 8,
        coarsePointer: true,
        maxTouchPoints: 5,
      }),
      "medium"
    );
  });

  it("keeps unknown-memory touch devices off the high tier", () => {
    assert.equal(
      resolveQualityTier({
        width: 1440,
        hardwareConcurrency: 8,
        coarsePointer: true,
        maxTouchPoints: 5,
      }),
      "medium"
    );
  });

  it("keeps each tier cheaper than the one above it", () => {
    assert.ok(QUALITY_PRESETS.low.maxSteps < QUALITY_PRESETS.medium.maxSteps);
    assert.ok(QUALITY_PRESETS.medium.maxSteps < QUALITY_PRESETS.high.maxSteps);
    assert.ok(QUALITY_PRESETS.low.diskDustCount < QUALITY_PRESETS.high.diskDustCount);
    assert.ok(QUALITY_PRESETS.low.pixelRatioLimit <= QUALITY_PRESETS.high.pixelRatioLimit);
  });

  it("uses the low tier on software renderers regardless of screen size", () => {
    assert.equal(
      resolveQualityTier({
        width: 1440,
        deviceMemory: 16,
        hardwareConcurrency: 12,
        softwareRenderer: true,
      }),
      "low"
    );
  });

  it("gives every tier a usable bloom chain, cheaper on lower tiers", () => {
    for (const tier of ["low", "medium", "high"]) {
      assert.ok(QUALITY_PRESETS[tier].bloomMips >= 1);
      assert.ok(QUALITY_PRESETS[tier].bloomStrength > 0);
      assert.ok(QUALITY_PRESETS[tier].bloomScale >= 0.5 && QUALITY_PRESETS[tier].bloomScale <= 1);
    }
    assert.ok(QUALITY_PRESETS.low.bloomMips <= QUALITY_PRESETS.medium.bloomMips);
    assert.ok(QUALITY_PRESETS.medium.bloomMips <= QUALITY_PRESETS.high.bloomMips);
    assert.ok(QUALITY_PRESETS.low.bloomScale <= QUALITY_PRESETS.medium.bloomScale);
    assert.ok(QUALITY_PRESETS.medium.bloomScale <= QUALITY_PRESETS.high.bloomScale);
    assert.ok(QUALITY_PRESETS.low.minDustScale <= QUALITY_PRESETS.medium.minDustScale);
    assert.ok(QUALITY_PRESETS.medium.minDustScale <= QUALITY_PRESETS.high.minDustScale);
  });
});

describe("stepAdaptiveQuality", () => {
  const limits = {
    initialDpr: 1.5,
    minDpr: 0.75,
    initialBloomScale: 1.0,
    minBloomScale: 0.5,
    initialDustScale: 1,
    minDustScale: 0.7,
    windowSize: 10,
    warmupSec: 0,
    cooldownSec: 0,
    maxUpgrades: 2,
  };

  it("ignores huge spike frames (tab switches / GC)", () => {
    const s = createAdaptiveQualityState(1.5, 1.0);
    assert.equal(stepAdaptiveQuality(s, 0.5, limits), null);
    assert.equal(s.windowFrames, 0);
  });

  it("sheds bloomScale before stepping DPR down on sustained slow frames", () => {
    const s = createAdaptiveQualityState(1.5, 1.0);
    let result = null;
    for (let i = 0; i < 20; i++) {
      result = stepAdaptiveQuality(s, 0.03, limits) ?? result;
    }
    assert.deepEqual(result, { dpr: 1.5, bloomScale: 0.75, dustScale: 1 });
  });

  it("sheds dust density after bloom is already at its floor", () => {
    const s = createAdaptiveQualityState(1.5, 0.5, 1);
    let result = null;
    for (let i = 0; i < 20; i++) {
      result = stepAdaptiveQuality(s, 0.03, { ...limits, initialBloomScale: 0.5 }) ?? result;
    }
    assert.deepEqual(result, { dpr: 1.5, bloomScale: 0.5, dustScale: 0.85 });
  });

  it("steps DPR down only after bloom and dust have been reduced", () => {
    const s = createAdaptiveQualityState(1.5, 0.5, 0.7);
    let result = null;
    for (let i = 0; i < 20; i++) {
      result = stepAdaptiveQuality(s, 0.03, { ...limits, initialBloomScale: 0.5 }) ?? result;
    }
    assert.equal(result?.bloomScale, 0.5);
    assert.equal(result?.dustScale, 0.7);
    assert.ok((result?.dpr ?? 1.5) < 1.5);
  });

  it("caps upward recoveries to prevent quality ping-pong", () => {
    const s = createAdaptiveQualityState(1.0, 0.5);
    let changes = 0;
    for (let i = 0; i < 200; i++) {
      if (stepAdaptiveQuality(s, 0.008, limits)) changes += 1;
    }
    assert.ok(changes <= limits.maxUpgrades);
  });
});

describe("introSpinRate", () => {
  const samples = Array.from({ length: 101 }, (_, i) => introSpinRate(i / 100));

  it("starts at rest and ends at full forward speed", () => {
    assert.equal(introSpinRate(0), 0);
    assert.equal(introSpinRate(1), 1);
  });

  it("never reverses: the reveal is clockwise only", () => {
    for (const rate of samples) assert.ok(rate >= 0);
  });

  it("speeds up monotonically without jumps", () => {
    for (let i = 1; i < samples.length; i++) {
      assert.ok(samples[i] >= samples[i - 1]);
      assert.ok(samples[i] - samples[i - 1] < 0.02);
    }
  });
});

describe("FLOW_PERIODS", () => {
  it("uses positive flow periods", () => {
    assert.ok(FLOW_PERIODS.disk > 0);
    assert.ok(FLOW_PERIODS.stream > 0);
  });
});

for (const [name, period] of Object.entries(FLOW_PERIODS)) {
  describe(`flowCrossfade (${name})`, () => {
    const times = Array.from({ length: 401 }, (_, i) => (i / 400) * period * 3);

    it("keeps the blend weight in [0, 1]", () => {
      for (const t of times) {
        const w = flowCrossfade(t, period)[2];
        assert.ok(w >= 0 && w <= 1);
      }
    });

    it("gives each noise copy zero weight at the instant its shear age resets", () => {
      const [f1, , w] = flowCrossfade(0, period);
      assert.equal(f1, 0);
      assert.equal(w, 0);
      const [, f2, wHalf] = flowCrossfade(period / 2, period);
      assert.equal(f2, 0);
      assert.ok(Math.abs(wHalf - 1) < 1e-12);
    });

    it("keeps both shear ages in [0, 1) and half a period apart", () => {
      for (const t of times) {
        const [f1, f2] = flowCrossfade(t, period);
        assert.ok(f1 >= 0 && f1 < 1);
        assert.ok(f2 >= 0 && f2 < 1);
        const gap = (f2 - f1 + 1) % 1;
        assert.ok(Math.abs(gap - 0.5) < 1e-9);
      }
    });

    it("changes the blend weight continuously, including across age resets", () => {
      for (let i = 1; i < times.length; i++) {
        const a = flowCrossfade(times[i - 1], period)[2];
        const b = flowCrossfade(times[i], period)[2];
        assert.ok(Math.abs(b - a) < 0.05);
      }
    });

    it("normalises the blend so noise contrast stays constant", () => {
      for (const t of times) {
        const [, , w, norm] = flowCrossfade(t, period);
        const amplitude = norm * Math.sqrt(w * w + (1 - w) * (1 - w));
        assert.ok(Math.abs(amplitude - 1) < 1e-9);
      }
    });

    it("writes the same crossfade state into an existing target", () => {
      const target = [0, 0, 0, 0];
      for (const t of times) {
        flowCrossfadeInto(target, t, period);
        assert.deepEqual(target, flowCrossfade(t, period));
      }
    });
  });
}

describe("scrollFade", () => {
  it("keeps the full base fade while the hero is in view", () => {
    assert.equal(scrollFade(1, 0), 1);
    assert.equal(scrollFade(0.4, 0), 0.4);
  });

  it("eases down to half the base fade once the hero scrolls away", () => {
    assert.equal(scrollFade(1, 1.1), 0.5);
    assert.equal(scrollFade(0.4, 2), 0.2);
  });

  it("decreases monotonically with scroll depth", () => {
    const a = scrollFade(1, 0.2);
    const b = scrollFade(1, 0.6);
    const c = scrollFade(1, 1.0);
    assert.ok(a >= b);
    assert.ok(b >= c);
  });
});

describe("shadowFade", () => {
  it("keeps the horizon fully opaque while the hero is in view", () => {
    assert.equal(shadowFade(0), 1);
    assert.equal(shadowFade(0.3), 1);
  });

  it("eases the horizon down to a quarter once the hero scrolls away", () => {
    assert.equal(shadowFade(1.1), 0.25);
    assert.equal(shadowFade(2), 0.25);
  });

  it("never increases with scroll depth", () => {
    const samples = [0, 0.3, 0.5, 0.7, 0.9, 1.1, 1.5].map(shadowFade);
    for (let i = 1; i < samples.length; i++) {
      assert.ok(samples[i] <= samples[i - 1]);
    }
  });
});

describe("resolveFraming", () => {
  it("centres the hole at full size on desktop", () => {
    const framing = resolveFraming(1440, 900);
    assert.equal(framing.offsetX, 0);
    assert.equal(framing.offsetY, 0);
    assert.equal(framing.baseFade, 1);
    assert.equal(framing.distanceScale, 1);
  });

  it("keeps the hole horizontally centred at every width", () => {
    for (const [w, h] of [[1920, 1080], [1280, 800], [1024, 768], [768, 1024], [390, 844]]) {
      assert.equal(resolveFraming(w, h).offsetX, 0);
    }
  });

  it("shrinks and dims the hole on compact desktop widths", () => {
    const framing = resolveFraming(1024, 768);
    assert.ok(framing.distanceScale > 1);
    assert.ok(framing.baseFade < 1);
  });

  it("centres, lifts and dims the hole on tablet and mobile", () => {
    const tablet = resolveFraming(768, 1024);
    const mobile = resolveFraming(390, 844);
    assert.equal(tablet.offsetX, 0);
    assert.equal(mobile.offsetX, 0);
    assert.ok(tablet.offsetY > 0.5);
    assert.ok(mobile.offsetY > tablet.offsetY);
    assert.ok(tablet.baseFade < 0.5);
    assert.ok(mobile.baseFade < tablet.baseFade);
    assert.ok(mobile.distanceScale > tablet.distanceScale);
  });
});

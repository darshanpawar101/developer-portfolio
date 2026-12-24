import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_BLACK_HOLE_CONFIG,
  QUALITY_PRESETS,
  resolveConfig,
  resolveFraming,
  resolveQualityTier,
  scrollFade,
  shadowFade,
} from "./config.ts";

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

  it("keeps each tier cheaper than the one above it", () => {
    assert.ok(QUALITY_PRESETS.low.maxSteps < QUALITY_PRESETS.medium.maxSteps);
    assert.ok(QUALITY_PRESETS.medium.maxSteps < QUALITY_PRESETS.high.maxSteps);
    assert.ok(QUALITY_PRESETS.low.diskDustCount < QUALITY_PRESETS.high.diskDustCount);
    assert.ok(QUALITY_PRESETS.low.pixelRatioLimit <= QUALITY_PRESETS.high.pixelRatioLimit);
  });

  it("gives every tier a usable bloom chain, cheaper on lower tiers", () => {
    for (const tier of ["low", "medium", "high"]) {
      assert.ok(QUALITY_PRESETS[tier].bloomMips >= 1);
      assert.ok(QUALITY_PRESETS[tier].bloomStrength > 0);
    }
    assert.ok(QUALITY_PRESETS.low.bloomMips <= QUALITY_PRESETS.medium.bloomMips);
    assert.ok(QUALITY_PRESETS.medium.bloomMips <= QUALITY_PRESETS.high.bloomMips);
  });
});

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
  it("places the hole to the right of the hero copy on desktop", () => {
    const framing = resolveFraming(1440, 900);
    assert.ok(framing.offsetX > 0.2);
    assert.equal(framing.baseFade, 1);
    assert.equal(framing.distanceScale, 1);
  });

  it("shrinks and dims the hole on compact desktop widths", () => {
    const framing = resolveFraming(1024, 768);
    assert.ok(framing.offsetX > 0);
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

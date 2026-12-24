/**
 * Procedural dust particle attributes.
 * Layer 0: thin orbiting disk dust, loosely clumped into log-spiral arms.
 * Layer 1: sparse halo dust on inclined orbits, reaching past the camera.
 */

import type { BlackHoleConfig } from "./config";
import { createRng } from "./rng";

export type DustAttributes = {
  count: number;
  positions: Float32Array;
  aRadius: Float32Array;
  aAngle: Float32Array;
  aIncl: Float32Array;
  aNode: Float32Array;
  aScale: Float32Array;
  aBrightness: Float32Array;
  aPhase: Float32Array;
  aLayer: Float32Array;
  aTrail: Float32Array;
};

const SPIRAL_ARMS = 3;
const TRAIL_FRACTION = 0.05;

export function generateDust(
  config: BlackHoleConfig,
  diskCount: number,
  haloCount: number
): DustAttributes {
  const count = diskCount + haloCount;
  const rng = createRng(config.seed);
  const gaussian = () => (rng() + rng() + rng() - 1.5) / 1.5;

  const attrs: DustAttributes = {
    count,
    positions: new Float32Array(count * 3),
    aRadius: new Float32Array(count),
    aAngle: new Float32Array(count),
    aIncl: new Float32Array(count),
    aNode: new Float32Array(count),
    aScale: new Float32Array(count),
    aBrightness: new Float32Array(count),
    aPhase: new Float32Array(count),
    aLayer: new Float32Array(count),
    aTrail: new Float32Array(count),
  };

  const inner = config.diskInnerRadius * 1.15;
  const outer = config.ringOuterRadius;

  for (let i = 0; i < diskCount; i++) {
    // Denser toward the inner disk
    const r = inner + (outer - inner) * Math.pow(rng(), 1.7);
    const clumped = rng() < 0.55;
    const arm = Math.floor(rng() * SPIRAL_ARMS);
    const spiralAngle = (arm / SPIRAL_ARMS) * Math.PI * 2 + 1.1 * Math.log(r / inner);

    attrs.aRadius[i] = r;
    attrs.aAngle[i] = clumped ? spiralAngle + gaussian() * 0.35 : rng() * Math.PI * 2;
    attrs.aIncl[i] = gaussian() * 0.025;
    attrs.aNode[i] = rng() * Math.PI * 2;
    attrs.aScale[i] = 0.45 + Math.pow(rng(), 3) * 0.9;
    attrs.aBrightness[i] = 0.35 + rng() * 0.65;
    attrs.aPhase[i] = rng();
    attrs.aLayer[i] = 0;
    attrs.aTrail[i] = r < config.diskOuterRadius * 0.8 && rng() < TRAIL_FRACTION ? 1 : 0;
  }

  for (let i = diskCount; i < count; i++) {
    attrs.aRadius[i] = 7 + 32 * Math.pow(rng(), 0.85);
    attrs.aAngle[i] = rng() * Math.PI * 2;
    attrs.aIncl[i] = (rng() - 0.5) * Math.PI;
    attrs.aNode[i] = rng() * Math.PI * 2;
    attrs.aScale[i] = 0.5 + Math.pow(rng(), 4) * 1.6;
    attrs.aBrightness[i] = 0.25 + rng() * 0.6;
    attrs.aPhase[i] = rng();
    attrs.aLayer[i] = 1;
    attrs.aTrail[i] = 0;
  }

  return attrs;
}

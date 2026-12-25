/**
 * Procedural dust particle attributes.
 * Layer 0: thin orbiting disk dust, loosely clumped into log-spiral arms.
 * Layer 1: sparse halo dust on inclined orbits, reaching past the camera.
 */

import * as THREE from "three";
import type { BlackHoleConfig } from "./config";
import { createRng } from "./rng";

/**
 * Single fullscreen clip-space triangle (-1..3).
 * Eliminates the diagonal quad seam across the black hole center, reduces
 * vertex count (3 vs 4), and avoids allocating a separate UV attribute.
 */
export function createFullscreenTriangle(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)
  );
  return geo;
}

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

const SPIRAL_ARMS = 4;
const TRAIL_FRACTION = 0.11;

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

  // Starting clear of the plunging region keeps lensed specks out of the gap
  // beside the shadow, where they read as noise against the photon ring
  const inner = config.diskInnerRadius * 1.35;
  const outer = config.ringOuterRadius;

  for (let i = 0; i < diskCount; i++) {
    // Denser toward the inner incandescent disk, trailing out through the ionized streams
    const r = inner + (outer - inner) * Math.pow(rng(), 1.5);
    const clumped = rng() < 0.62;
    const arm = Math.floor(rng() * SPIRAL_ARMS);
    const spiralAngle = (arm / SPIRAL_ARMS) * Math.PI * 2 + 1.85 * Math.log(r / inner);

    attrs.aRadius[i] = r;
    attrs.aAngle[i] = clumped ? spiralAngle + gaussian() * 0.42 : rng() * Math.PI * 2;
    attrs.aIncl[i] = gaussian() * (0.022 + 0.045 * Math.max(0, (r - inner) / (outer - inner)));
    attrs.aNode[i] = rng() * Math.PI * 2;
    attrs.aScale[i] = 0.42 + Math.pow(rng(), 3.2) * 1.15;
    attrs.aBrightness[i] = 0.3 + rng() * 0.7;
    attrs.aPhase[i] = rng();
    attrs.aLayer[i] = 0;
    attrs.aTrail[i] = r < config.diskOuterRadius * 0.85 && rng() < TRAIL_FRACTION ? 1 : 0;
  }

  for (let i = diskCount; i < count; i++) {
    attrs.aRadius[i] = 7.5 + 36 * Math.pow(rng(), 0.88);
    attrs.aAngle[i] = rng() * Math.PI * 2;
    attrs.aIncl[i] = (rng() - 0.5) * Math.PI;
    attrs.aNode[i] = rng() * Math.PI * 2;
    attrs.aScale[i] = 0.42 + Math.pow(rng(), 4.2) * 1.75;
    attrs.aBrightness[i] = 0.22 + rng() * 0.62;
    attrs.aPhase[i] = rng();
    attrs.aLayer[i] = 1;
    attrs.aTrail[i] = 0;
  }

  return attrs;
}

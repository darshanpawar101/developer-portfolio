/**
 * Procedural accretion-disk particle attribute generation.
 * Logarithmic spiral arms, density falloff, Perlin perturbations.
 */

import type { BlackHoleConfig } from "./config";
import { createPerlin, createRng } from "./rng";

export type AccretionAttributes = {
  positions: Float32Array;
  aRadius: Float32Array;
  aAngle: Float32Array;
  aArm: Float32Array;
  aScale: Float32Array;
  aBrightness: Float32Array;
  aPhase: Float32Array;
  aLifetime: Float32Array;
  aNoiseOffset: Float32Array;
};

/**
 * Sample radius with density decreasing outward.
 * probability ∝ r * (1 - rNorm)^densityFalloff  (area element × falloff)
 */
function sampleRadius(
  rng: () => number,
  inner: number,
  outer: number,
  falloff: number
): number {
  // Inverse-CDF approximation via rejection on powered distribution
  for (let attempt = 0; attempt < 8; attempt++) {
    const u = rng();
    // Bias toward inner: use power curve
    const rNorm = 1 - Math.pow(1 - u, 1 / Math.max(falloff, 0.5));
    const r = inner + rNorm * (outer - inner);
    const weight = Math.pow(1 - rNorm, falloff) * (0.35 + rNorm);
    if (rng() < weight * 0.85 + 0.15) return r;
  }
  const u = rng();
  return inner + (1 - Math.pow(1 - u, 1.4)) * (outer - inner);
}

export function generateAccretionDisk(config: BlackHoleConfig): AccretionAttributes {
  const count = config.particleCount;
  const rng = createRng(config.seed);
  const noise = createPerlin(config.seed + 17);

  const positions = new Float32Array(count * 3);
  const aRadius = new Float32Array(count);
  const aAngle = new Float32Array(count);
  const aArm = new Float32Array(count);
  const aScale = new Float32Array(count);
  const aBrightness = new Float32Array(count);
  const aPhase = new Float32Array(count);
  const aLifetime = new Float32Array(count);
  const aNoiseOffset = new Float32Array(count * 3);

  const arms = Math.max(1, Math.floor(config.spiralArmCount));
  const {
    diskInnerRadius: inner,
    diskOuterRadius: outer,
    windingFactor,
    radialExpansion,
    armSeparation,
    densityFalloff,
    particleLifetime,
  } = config;

  for (let i = 0; i < count; i++) {
    const armIndex = i % arms;
    const armBase = (armIndex / arms) * Math.PI * 2;

    const r = sampleRadius(rng, inner, outer, densityFalloff);
    const rNorm = (r - inner) / Math.max(outer - inner, 1e-5);

    // Logarithmic spiral: θ = arm + winding * ln(r / inner)
    const spiralAngle =
      armBase +
      windingFactor * Math.log(Math.max(r / inner, 1.001)) * radialExpansion +
      (rng() - 0.5) * armSeparation;

    // Perlin perturbation in polar space
    const n =
      noise(r * 0.12 * config.noiseScale, armIndex * 0.7, spiralAngle * 0.5) *
      config.turbulenceStrength;
    const rPerturbed = r + n * 0.4 * rNorm * (outer - inner) * 0.05;
    const aPerturbed = spiralAngle + n * 0.15;

    aRadius[i] = rPerturbed;
    aAngle[i] = aPerturbed;
    aArm[i] = armBase;

    aScale[i] = 0.35 + Math.pow(rng(), 1.3) * 0.9;
    // Brighter near inner radius
    aBrightness[i] = 0.35 + (1 - rNorm) * 0.65 + rng() * 0.15;
    aPhase[i] = rng();
    aLifetime[i] = particleLifetime * (0.6 + rng() * 0.8);

    aNoiseOffset[i * 3] = rng() * 10;
    aNoiseOffset[i * 3 + 1] = rng() * 10;
    aNoiseOffset[i * 3 + 2] = rng() * 10;

    // Rest positions (shader fully drives animation)
    positions[i * 3] = Math.cos(aPerturbed) * rPerturbed;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = Math.sin(aPerturbed) * rPerturbed;
  }

  return {
    positions,
    aRadius,
    aAngle,
    aArm,
    aScale,
    aBrightness,
    aPhase,
    aLifetime,
    aNoiseOffset,
  };
}

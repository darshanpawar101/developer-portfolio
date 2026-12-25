/**
 * GLSL for the black hole background.
 *
 * Core: a full-screen pass that integrates light rays through a Schwarzschild
 * metric (units of rs = 1). Lensing of the disk, plunging wisps, the photon
 * ring and the shadow emerge directly from geodesic ray paths.
 *
 * Dust: GPU point sprites whose apparent position is bent with the
 * point-lens equation, so particles behind the hole slide around it.
 *
 * Real-time astrophysical approximation: rays are integrated with an adaptive
 * Velocity Verlet step budget, the disk blends a corrugated dense midplane
 * slab (Novikov-Thorne-like profile + nested domain-warped FBM/ridged plasma
 * + plunging-region tendrils) with a flared volumetric ionized corona and
 * organic outer blue/cyan/violet tidal streams.
 */

import { FLOW_PERIODS, SCHWARZSCHILD } from "./config";

const glslFloat = (x: number) => x.toFixed(6);

/** Shared Schwarzschild model (rs = 1) and thin-disk physics */
const GLSL_PHYSICS = /* glsl */ `
#define BH_MASS ${glslFloat(SCHWARZSCHILD.mass)}
#define R_HORIZON ${glslFloat(SCHWARZSCHILD.horizonRadius)}
#define R_PHOTON ${glslFloat(SCHWARZSCHILD.photonSphereRadius)}
#define R_ISCO ${glslFloat(SCHWARZSCHILD.iscoRadius)}
#define B_CRIT ${glslFloat(SCHWARZSCHILD.criticalImpact)}

/* Novikov-Thorne-like effective temperature, normalised to 1 at its peak.
   T ∝ r^-3/4 (1 - √(r_in / r))^1/4 peaks at r = 49/36 r_in, where the edge
   term equals 1/7. The zero-torque inner edge makes T fall to 0 at r_in. */
float diskTemperature(float r, float rIn) {
  float rPeak = rIn * 49.0 / 36.0;
  float ratio = max(r / rPeak, 1e-4);
  float invS = inversesqrt(ratio);
  float edge = max(1.0 - sqrt(rIn / max(r, rIn * 1e-3)), 0.0);
  // ratio^-0.75 * (7 * edge)^0.25 without pow()
  return invS * sqrt(invS) * sqrt(sqrt(7.0 * edge));
}

/* Circular-orbit speed measured by a local static observer: v = √(M / (r - 2M)).
   Equals c/2 at the ISCO. */
float orbitalBeta(float r) {
  return sqrt(BH_MASS / max(r - 2.0 * BH_MASS, 0.85));
}

/* Observed / emitted frequency for disk gas seen by a distant observer:
   special-relativistic Doppler factor times the static gravitational redshift.
   cosTheta is between the gas velocity and the photon's direction of travel. */
float redshiftFactor(float r, float beta, float cosTheta) {
  float gamma = inversesqrt(max(1.0 - beta * beta, 1e-4));
  float doppler = 1.0 / (gamma * (1.0 - beta * cosTheta));
  return doppler * sqrt(max(1.0 - 2.0 * BH_MASS / max(r, R_HORIZON * 1.01), 0.0));
}
`;

/** 3D simplex noise (Ashima / Stefan Gustavson) */
export const GLSL_NOISE = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

/**
 * Multi-spectrum astrophysical palette:
 * Deep cosmic navy/crimson shadows -> molten red -> fiery orange -> intense
 * amber -> golden yellow -> incandescent white-hot inner plasma, interwoven
 * with electric blue, luminous cyan and subtle violet ionized transitions.
 */
const GLSL_PALETTE = /* glsl */ `
vec3 temperatureColor(float t) {
  vec3 c = vec3(0.08, 0.012, 0.032);
  c = mix(c, vec3(0.56, 0.038, 0.022), smoothstep(0.06, 0.28, t));
  c = mix(c, vec3(0.92, 0.16,  0.024), smoothstep(0.28, 0.52, t));
  c = mix(c, vec3(1.0,  0.42,  0.055), smoothstep(0.52, 0.76, t));
  c = mix(c, vec3(1.0,  0.74,  0.22),  smoothstep(0.76, 1.02, t));
  c = mix(c, vec3(1.0,  0.96,  0.86),  smoothstep(1.02, 1.48, t));
  return c;
}

vec3 ionizedColor(float phase) {
  vec3 navy   = vec3(0.04, 0.06, 0.22);
  vec3 violet = vec3(0.46, 0.16, 0.92);
  vec3 blue   = vec3(0.14, 0.42, 0.98);
  vec3 cyan   = vec3(0.16, 0.86, 1.00);
  vec3 c = mix(navy, violet, smoothstep(0.0, 0.36, phase));
  c = mix(c, blue, smoothstep(0.32, 0.68, phase));
  c = mix(c, cyan, smoothstep(0.64, 1.0, phase));
  return c;
}

vec3 accretionColor(float gT, float rNorm, float ionPhase, float ionAmt, float hotspot, float g) {
  vec3 hot = temperatureColor(gT);
  // Subtle relativistic blueshift only on the hottest approaching inner rim
  float blueShift = smoothstep(1.12, 1.54, g) * smoothstep(0.88, 1.38, gT);
  hot = mix(hot, vec3(0.74, 0.89, 1.0), blueShift * 0.34);
  // Deep molten crimson folds along cooler mid/outer shear lanes
  vec3 ion = ionizedColor(ionPhase);
  float crimsonEdge = smoothstep(0.34, 0.88, rNorm) * (1.0 - smoothstep(0.48, 1.02, gT));
  hot = mix(hot, vec3(0.54, 0.035, 0.10), crimsonEdge * 0.56);
  vec3 col = mix(hot, ion * (0.48 + 0.52 * clamp(gT, 0.20, 1.05)), clamp(ionAmt, 0.0, 0.62));
  // Concentrated white-gold & faint electric-cyan magnetic reconnection knots
  vec3 knotCol = mix(vec3(1.0, 0.90, 0.64), vec3(0.66, 0.92, 1.0), smoothstep(0.58, 1.0, rNorm) * 0.52);
  col = mix(col, knotCol * 1.12, clamp(hotspot * 0.58, 0.0, 0.72));
  return col;
}
`;

/**
 * Hue-preserving filmic tone map blended with ACES so fiery orange, gold,
 * crimson, electric blue, cyan and violet stay richly separated while the
 * hottest inner plasma still burns incandescent white-hot.
 */
export const GLSL_TONEMAP = /* glsl */ `
vec3 acesFit(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 filmicTonemap(vec3 c) {
  c = max(c, vec3(0.0));
  float peak = max(c.r, max(c.g, c.b));
  float mappedPeak = acesFit(vec3(peak)).r;
  vec3 huePreserved = c * (mappedPeak / max(peak, 1e-4));
  vec3 tm = mix(huePreserved, acesFit(c), 0.36);
  // Subtle cinematic shadow depth & cool deep-space toe without washing out blacks
  float lum = dot(tm, vec3(0.2126, 0.7152, 0.0722));
  tm *= 0.96 + 0.08 * smoothstep(0.04, 0.55, lum);
  vec3 coolToe = vec3(0.008, 0.012, 0.032) * smoothstep(0.015, 0.14, lum) * (1.0 - smoothstep(0.14, 0.42, lum));
  return clamp(tm + coolToe * 0.35, 0.0, 1.0);
}
`;

/* ── Core: ray-traced horizon, volumetric lensed disk, photon ring, stars ─ */

export const coreVertex = /* glsl */ `
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
varying vec3 vDir;

void main() {
  // Far-plane unprojection is affine in NDC, so the interpolated ray stays exact
  vec4 view = uInvProj * vec4(position.xy, 1.0, 1.0);
  vDir = mat3(uCamWorld) * (view.xyz / view.w);
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const coreFragment = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uSpinTime;
uniform float uIntro;
uniform float uSpinDir;
uniform float uFade;
uniform float uShadowFade;
uniform float uHdr;
uniform float uThemeMode;
uniform float uExposure;
uniform float uGlow;
uniform float uOrbit;
uniform float uDiskInner;
uniform float uDiskOuter;
uniform float uRingOuter;
uniform float uBound;
uniform float uPixelAngle;
uniform vec3 uCamPos;
// Precomputed once per frame on CPU: (f1, f2, w, invNorm)
uniform vec4 uFlow;
uniform vec4 uStreamFlow;

varying vec3 vDir;

// Disk half-thickness over radius; sets the midplane slab's vertical undulation
#define DISK_ASPECT 0.024
// Vertical optical depth scale of the densest equatorial plasma
#define DISK_TAU 0.62
// Artistic emission scale: keeps bright inner filaments crisp while glowing richly
#define DISK_EMISSION 2.55
// Residual photon-ring light for n ≥ 3 orbits beyond the step budget
#define PHOTON_RING_GAIN 1.1
// Outer ionized tidal stream optical depth & emission scales (delicate airy wisps)
#define RING_TAU 0.024
#define RING_EMISSION 2.65
// Keplerian flow periods, shared with the CPU crossfade in BlackHoleCore
#define FLOW_PERIOD ${glslFloat(FLOW_PERIODS.disk)}
#define STREAM_FLOW_PERIOD ${glslFloat(FLOW_PERIODS.stream)}
// Measured means of snoise-derived terms, substituted for layers finer than a pixel:
// (1 - |n|)^2 for ridged octaves, smoothstep(-0.2, 0.85, n) for the fine filaments,
// and the value of 1 - |n| whose cube / 3.5th power matches the wisp and tendril means
#define RIDGE_MEAN 0.52
#define FINE_SHAPE_MEAN 0.24
#define WISP_RIDGE_MEAN 0.75
// Log-spiral winding of the broad billows and the tight filament arms
#define PITCH_BROAD 1.6
#define PITCH_TIGHT 2.4

${GLSL_PHYSICS}
${GLSL_NOISE}
${GLSL_PALETTE}
${GLSL_TONEMAP}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

/* Weight for a polar noise layer: 1 while its features span several pixels,
   0 once they shrink below one. px is the pixel footprint divided by radius,
   freq the layer's angular frequency and pitch its log-spiral winding, so
   px * freq * (1 + pitch) is the footprint measured in noise-space units. */
float detailWeight(float px, float freq, float pitch) {
  return 1.0 - smoothstep(0.18, 0.5, px * freq * (1.0 + pitch));
}

float ridged(vec3 p, float detail) {
  float n0 = 1.0 - abs(snoise(p));
  float n1sq = RIDGE_MEAN;
  if (detail > 0.0) {
    float n1 = 1.0 - abs(snoise(p * 2.18 + vec3(4.3, 1.9, 6.7)));
    n1sq = mix(RIDGE_MEAN, n1 * n1, detail);
  }
  return (0.55 * n0 * n0 + 0.275 * n1sq) * 1.212121;
}

float maxc(vec3 c) { return max(c.r, max(c.g, c.b)); }

float invSqrtCube(float x) {
  float inv = inversesqrt(x);
  return inv / x;
}

/* Weak-field deflection (2rs/b in total) still owed between pos and infinity
   for a straight ray leaving pos along dir. */
float weakDeflection(vec3 pos, vec3 dir) {
  float b = length(cross(pos, dir));
  return (1.0 - dot(pos, dir) / max(length(pos), 1e-4)) / max(b, 1e-3);
}

vec3 bendToward(vec3 pos, vec3 dir, float amount) {
  vec3 c = pos - dir * dot(pos, dir);
  float l = length(c);
  if (l < 1e-4) return dir;
  return normalize(dir - (c / l) * amount);
}

/* Multi-layered polar plasma field:
   x = macro billowing density
   y = razor-fine ridged luminous filaments
   z = dark magnetic lane contrast
   w = localized swirling hotspots / reconnection flares */
vec4 plasma(float a, float r, float lr, float seedShift, float px) {
  float inflow = uTime * 0.032;
  float breathe = uTime * 0.014;

  // Dual-pitch spiral arms prevent concentric vinyl-groove rings. Every layer's
  // log-radius frequency is kept within ~4x of its across-spiral frequency, so
  // features read as sheared plasma cells rather than endless concentric strands
  // (Keplerian shear from the flow adds the remaining elongation over time).
  float sBroad = a + PITCH_BROAD * lr + seedShift;
  float sTight = a + PITCH_TIGHT * lr - seedShift * 0.6;
  vec2 csB = vec2(cos(sBroad), sin(sBroad));
  vec2 csT = vec2(cos(sTight), sin(sTight));

  // First-stage domain warp driven by turbulent shear
  vec3 wp1 = vec3(csB * 1.45, lr * 2.2 + inflow * 0.6 + breathe);
  vec2 warp = vec2(snoise(wp1), snoise(wp1 + vec3(5.2, 1.3, 2.8)));

#if OCTAVES >= 3
  // Second-stage nested warp creates organic Kelvin-Helmholtz eddies with 1 snoise
  vec3 wp2 = vec3(csT * 1.9 + warp * 0.58, lr * 3.0 + inflow * 0.85 - breathe * 0.7);
  float w2 = snoise(wp2 + vec3(1.9, 6.4, 0.7));
  vec2 warp2 = vec2(w2, -w2 * 0.72 + warp.x * 0.45);
  vec2 totalWarp = warp * 0.42 + warp2 * 0.30;
#else
  vec2 totalWarp = warp * 0.48;
#endif

  // 2-octave macro density (high-frequency filament detail comes from ridged + fine below)
  vec3 bp = vec3(csB * 2.35 + totalWarp, lr * 3.0 + inflow + totalWarp.x * 0.35);
  float broad = 0.5 * snoise(bp) + 0.25 * snoise(bp * 2.07 + vec3(1.7, 9.2, 3.1));

  // Crisp glowing filaments & chaotic sheared plasma ribbons. Layers finer than
  // the pixel footprint fade to their mean, which removes moire on the lensed arcs.
  float dRidge = detailWeight(px, 3.1, PITCH_TIGHT);
  float ridgeA = RIDGE_MEAN;
  if (dRidge > 0.0) {
    float rA = ridged(vec3(csT * 3.1 + totalWarp * 1.15, lr * 5.0 + inflow * 1.55),
                      detailWeight(px, 6.76, PITCH_TIGHT));
    ridgeA = mix(RIDGE_MEAN, rA, dRidge);
  }
#if OCTAVES >= 4
  float dFine = detailWeight(px, 6.4, PITCH_TIGHT);
  float fine = 0.0;
  float fineShape = FINE_SHAPE_MEAN;
  if (dFine > 0.0) {
    float fineRaw = snoise(vec3(csT * 6.4 + totalWarp * 0.95, lr * 9.0 + inflow * 2.2));
    fine = fineRaw * dFine;
    fineShape = mix(FINE_SHAPE_MEAN, smoothstep(-0.2, 0.85, fineRaw), dFine);
  }
  float fil = clamp(ridgeA * 0.78 + fineShape * 0.32, 0.0, 1.0);
#else
  float fine = ridgeA * 2.0 - 1.0;
  float fil = ridgeA;
#endif

  // Cool dark absorption troughs between bright magnetic arms
  float lanes = smoothstep(-0.72, 0.16, broad + (fil - 0.5) * 0.42);

  // Swirling localized energy hotspots — reuses fine/ridgeA instead of extra 3D snoise
  float hotRaw = snoise(vec3(csB * 1.85 + totalWarp * 0.8, lr * 2.8 + uTime * 0.028 + 7.3));
  float hotPulse = 0.88 + 0.12 * sin(uTime * 0.34 + sBroad * 1.5 + lr * 3.2);
#if OCTAVES >= 3
  float hotBase = smoothstep(0.34, 0.9, hotRaw * 0.68 + fine * 0.34);
#else
  float hotBase = smoothstep(0.36, 0.92, hotRaw);
#endif
  float hotspot = hotBase * sqrt(hotBase) * hotPulse;

  return vec4(broad, fil, lanes, hotspot);
}

/* Thin-disk vertical corrugation (takes unit XZ direction to skip atan/cos/sin) */
float diskHeight(float r, vec2 dirXZ, float lr) {
  // Multiply dirXZ by r-scale without trig; double-angle identity for sin(2φ)
  float sin2 = 2.0 * dirXZ.x * dirXZ.y;
  float cos2 = dirXZ.x * dirXZ.x - dirXZ.y * dirXZ.y;
  float phase = lr * 2.2 - uTime * 0.04;
  float twist = 0.35 * (sin2 * cos(phase) - cos2 * sin(phase));
  float warp = snoise(vec3(dirXZ * 1.65, lr * 1.45 + uTime * 0.018));
  return DISK_ASPECT * r * (warp + twist);
}

/* Organic outer ionized tidal streams: electric blue, luminous cyan, violet
   and fading crimson embers seamlessly branching from the outer accretion disk. */
vec4 sampleOuterStreams(float r, float phi, float g, float slab, float px, float lr) {
  if (uIntro <= 0.45) return vec4(0.0);

  float span = max(uRingOuter - uDiskOuter * 0.82, 1.0);
  float u = clamp((r - uDiskOuter * 0.82) / span, 0.0, 1.0);
  float fadeIn = smoothstep(0.0, 0.18, u);
  float fadeOut = 1.0 - smoothstep(0.68, 1.0, u);
  float radialEnv = fadeIn * fadeOut;
  if (radialEnv < 0.004) return vec4(0.0);

  // Fast unwarped radial band rejection (accounts for max ±0.72 warp wobble)
  if (r < uDiskOuter * 1.04 - 2.1 || r > uDiskOuter * 1.38 + 2.6) return vec4(0.0);

  // Shear each radial band smoothly along Keplerian rotation (CPU-precomputed weights)
  float omega = uOrbit * invSqrtCube(max(r, 2.0));
  float sw = uStreamFlow.z;

  float a1 = phi - omega * uStreamFlow.x * STREAM_FLOW_PERIOD;
  float wob;
  float clump;
  float ridge;

  if (sw > 0.985) {
    float sp1 = a1 + 2.6 * lr;
    vec2 cs1 = vec2(cos(sp1), sin(sp1));
    wob = snoise(vec3(vec2(cos(a1), sin(a1)) * 1.45, lr * 1.8 + uTime * 0.012));
    clump = snoise(vec3(cs1 * 2.9, 3.0 + lr * 2.4));
    ridge = 1.0 - abs(snoise(vec3(cs1 * 5.8, 7.2 + lr * 3.4)));
  } else if (sw < 0.015) {
    float a2 = phi - omega * uStreamFlow.y * STREAM_FLOW_PERIOD + 1.9;
    float sp2 = a2 + 2.6 * lr;
    vec2 cs2 = vec2(cos(sp2), sin(sp2));
    wob = snoise(vec3(vec2(cos(a2), sin(a2)) * 1.45, lr * 1.8 + uTime * 0.012 + 4.1));
    clump = snoise(vec3(cs2 * 2.9, 3.0 + lr * 2.4));
    ridge = 1.0 - abs(snoise(vec3(cs2 * 5.8, 7.2 + lr * 3.4)));
  } else {
    float a2 = phi - omega * uStreamFlow.y * STREAM_FLOW_PERIOD + 1.9;
    float sp1 = a1 + 2.6 * lr;
    float sp2 = a2 + 2.6 * lr;
    vec2 cs1 = vec2(cos(sp1), sin(sp1));
    vec2 cs2 = vec2(cos(sp2), sin(sp2));
    float wob1 = snoise(vec3(vec2(cos(a1), sin(a1)) * 1.45, lr * 1.8 + uTime * 0.012));
    float wob2 = snoise(vec3(vec2(cos(a2), sin(a2)) * 1.45, lr * 1.8 + uTime * 0.012 + 4.1));
    wob = mix(wob2, wob1, sw);
    float clump1 = snoise(vec3(cs1 * 2.9, 3.0 + lr * 2.4));
    float clump2 = snoise(vec3(cs2 * 2.9, 3.0 + lr * 2.4));
    clump = mix(clump2, clump1, sw);
    float ridge1 = 1.0 - abs(snoise(vec3(cs1 * 5.8, 7.2 + lr * 3.4)));
    float ridge2 = 1.0 - abs(snoise(vec3(cs2 * 5.8, 7.2 + lr * 3.4)));
    ridge = mix(ridge2, ridge1, sw);
  }

  ridge = mix(WISP_RIDGE_MEAN, ridge, detailWeight(px, 5.8, 2.6));

  float rWarp = r + wob * 0.72 * (0.4 + 0.6 * u);
  float e1 = (rWarp - uDiskOuter * 1.04) * (1.0 / 0.42);
  float e2 = (rWarp - uDiskOuter * 1.20) * (1.0 / 0.56);
  float e3 = (rWarp - uDiskOuter * 1.38) * (1.0 / 0.74);
  float d1 = exp(-(e1 * e1));
  float d2 = exp(-(e2 * e2));
  float d3 = exp(-(e3 * e3));
  if (d1 + d2 + d3 < 0.004) return vec4(0.0);

  float wispy = ridge * ridge * ridge;
  // Crisp cosmic dark gaps between delicate ionized filaments
  float structure = smoothstep(-0.05, 0.8, clump) * (0.07 + 1.5 * wispy);
  float env = radialEnv * structure;

  float t1 = d1 * env * slab * RING_TAU;
  float t2 = d2 * env * slab * RING_TAU * 0.72;
  float t3 = d3 * env * slab * RING_TAU * 0.46;

  vec3 c = vec3(1.0) - exp(-vec3(t1, t2, t3));
  vec3 violetCol = mix(vec3(0.56, 0.10, 0.34), vec3(0.50, 0.22, 1.0), smoothstep(0.02, 0.34, u));
  vec3 blueCol   = vec3(0.16, 0.46, 1.0);
  vec3 cyanCol   = vec3(0.20, 0.88, 1.0);
  vec3 col = violetCol * c.x + blueCol * c.y + cyanCol * c.z;

  float pulse = 0.90 + 0.10 * sin(uTime * 0.27 + phi * 2.0 + r * 0.35);
  float introFade = smoothstep(0.45, 1.0, uIntro);
  float alpha = 1.0 - (1.0 - c.x) * (1.0 - c.y) * (1.0 - c.z);
  float gc = clamp(g, 0.45, 1.65);
  float gBoost = gc * gc * sqrt(gc);
  return vec4(col * RING_EMISSION * gBoost * pulse * introFade, alpha * introFade * 0.82);
}

/* Wispy, heavily sheared plunging-region tendrils spiraling from ISCO down
   toward the photon sphere, feathering cleanly into the pitch-black shadow. */
vec4 samplePlunging(float r, float phi, float g, float slab, float px, float lr) {
  float pMin = R_PHOTON * 1.24;
  if (r < pMin || uIntro <= 0.12) return vec4(0.0);
  float u = clamp((r - pMin) / max(uDiskInner - pMin, 0.1), 0.0, 1.0);
  float omega = uOrbit * invSqrtCube(max(r, 1.8));
  float swirl = phi - omega * uSpinTime * 0.65 + 4.8 * lr;
  float n = snoise(vec3(vec2(cos(swirl), sin(swirl)) * 3.0, lr * 3.2 - uTime * 0.08));
  // Sub-pixel tendrils sparkle; blend toward a smooth mean glow instead
  float t1 = mix(WISP_RIDGE_MEAN, 1.0 - abs(n), detailWeight(px, 3.0, 4.8));
  float tendrils = t1 * t1 * t1 * sqrt(max(t1, 0.0));
  float mask = smoothstep(0.0, 0.68, u) * (u * u * sqrt(max(u, 0.0)));
  float tau = mask * tendrils * slab * 0.13;
  float cov = 1.0 - exp(-tau);
  float gT = clamp(g * (0.68 + 0.48 * u + 0.22 * tendrils), 0.15, 1.42);
  vec3 col = mix(vec3(0.72, 0.12, 0.04), temperatureColor(gT), u);
  float reveal = smoothstep(0.12, 0.50, uIntro);
  return vec4(col * cov * (g * g * g) * 1.25 * reveal, cov * 0.42 * reveal);
}

/* Emission (rgb) and opacity (a) where a ray passes through the disk slab,
   plunging tendrils, or outer ionized streams. rayDir is backward-traced, so
   photons travel along -rayDir. */
vec4 sampleDisk(vec3 p, vec3 rayDir, float r, float footprint) {
  if (r < R_PHOTON * 1.16 || r > uRingOuter) return vec4(0.0);

  float phi = atan(p.z, p.x);
  vec3 tangent = vec3(-p.z, 0.0, p.x) / max(r, 1e-4);
  float beta = orbitalBeta(r) * uSpinDir;
  float g = redshiftFactor(r, beta, dot(tangent, -rayDir));
  // Grazing rays cross more plasma, so optical depth scales as 1/|cos i|
  float slab = 1.0 / max(abs(rayDir.y), 0.09);
  float px = footprint / max(r, 1.0);
  float lr = log(max(r, 1.0));

  if (r < uDiskInner) return samplePlunging(r, phi, g, slab, px, lr);
  if (r > uDiskOuter) return sampleOuterStreams(r, phi, g, slab, px, lr);

  float rn = clamp((r - uDiskInner) / max(uDiskOuter - uDiskInner, 1e-3), 0.0, 1.0);

  // Keplerian differential shear with CPU-precomputed smooth raised-cosine weights
  float omega = uOrbit * invSqrtCube(max(r, 1.5));
  float w = uFlow.z;
  vec4 n;
  if (w > 0.985) {
    n = plasma(phi - omega * uFlow.x * FLOW_PERIOD, r, lr, 0.0, px);
  } else if (w < 0.015) {
    n = plasma(phi - omega * uFlow.y * FLOW_PERIOD + 2.35, r, lr, 3.7, px);
  } else {
    vec4 n1 = plasma(phi - omega * uFlow.x * FLOW_PERIOD, r, lr, 0.0, px);
    vec4 n2 = plasma(phi - omega * uFlow.y * FLOW_PERIOD + 2.35, r, lr, 3.7, px);
    n = (n1 * w + n2 * (1.0 - w)) * uFlow.w;
  }

  float broad = n.x;
  float fil = n.y;
  float lanes = n.z;
  float hotspot = n.w;

  // Radial density: luminous inner core tapering organically to diffuse outer wisps.
  // Broad billows carry the mass; filaments thin out and break where billows do.
  float innerRamp = smoothstep(0.0, 0.09, rn);
  float outerEdge = 1.0 - smoothstep(0.38, 1.0, rn);
  float billow = smoothstep(-0.55, 0.6, broad);
  float fil2 = fil * fil;
  float strands = fil2 * sqrt(max(fil, 0.0)) * mix(0.3, 1.0, billow);
  float filamentBody = 0.2 + 0.7 * billow + 1.1 * strands + 0.62 * hotspot;
  float density = innerRamp * outerEdge * sqrt(uDiskInner / max(r, uDiskInner)) * filamentBody * (0.1 + 0.9 * lanes);

  // Local dissipation: crisp contrast between dark crimson troughs & white-hot filaments
  float heat = (0.5 + 0.34 * billow + 0.55 * fil) * (1.0 + 0.85 * hotspot);
  float pulse = 0.94 + 0.06 * sin(uTime * 0.42 + rn * 5.0 + phi);
  // Colour temperature holds its peak inward of r_peak, so the inner rim burns
  // hottest while innerRamp still feathers its opacity into the plunging region
  float tEmit = diskTemperature(max(r, uDiskInner * (49.0 / 36.0)), uDiskInner)
              * sqrt(sqrt(max(heat, 0.04))) * pulse;

  // Organic cool ionization bleeds into outer filaments & dark-lane shoulders,
  // and electric blue / violet glows faintly in the lanes between hot strands
  float ionPhase = clamp(0.18 + 0.85 * smoothstep(0.38, 1.0, rn) + 0.26 * broad - 0.16 * fil, 0.0, 1.0);
  float ionAmt = smoothstep(0.46, 0.98, rn) * (0.18 + 0.46 * (1.0 - fil) + 0.20 * max(-broad, 0.0));
  ionAmt += smoothstep(0.68, 0.98, rn) * smoothstep(0.58, 0.92, fil) * 0.16;
  ionAmt += (1.0 - lanes) * smoothstep(0.2, 0.72, rn) * 0.3;

  // Doppler shifts colour less than brightness, so the approaching side stays
  // gold with white-hot strands rather than a uniform cream wash. The outer
  // disc grades a little cooler than its emission so it settles into crimson.
  float gSafe = max(g, 1e-3);
  float gCol = exp2(0.62 * log2(gSafe)) * (1.0 - 0.3 * smoothstep(0.3, 1.0, rn));
  vec3 col = accretionColor(gCol * tEmit, rn, ionPhase, ionAmt, hotspot, g);

  // Soft-compress g^3 beaming above 1 so filament contrast survives on the bright side
  float beam = g * g * g;
  if (beam > 1.0) beam = beam * 1.3 / (1.0 + 0.3 * beam);
  float tE2 = tEmit * tEmit;
  float source = (tE2 * tE2) * beam * DISK_EMISSION * (0.82 + 0.58 * fil2);
  float coverage = 1.0 - exp(-DISK_TAU * density * slab);

  // Intro: disk ignites at the ISCO and unrolls outward
  float reveal = 1.0 - smoothstep(uIntro * 1.35 - 0.3, uIntro * 1.35, rn);
  vec4 mainDisk = vec4(col * source * coverage * reveal, min(coverage, 0.94) * reveal);

  // Overlap seamlessly into the delicate outer ionized tidal streams
  if (r > uDiskOuter * 0.86) {
    vec4 outer = sampleOuterStreams(r, phi, g, slab, px, lr);
    float oA = outer.a * (1.0 - mainDisk.a * 0.78);
    mainDisk.rgb += outer.rgb * (1.0 - mainDisk.a * 0.62);
    mainDisk.a = min(1.0, mainDisk.a + oA);
  }
  return mainDisk;
}

/* 3-layer gravitationally lensed starfield with realistic spectral colors.
   Stars are point sources, so each is drawn as a round screen-space Gaussian:
   its sky offset maps back to pixels through the least-squares inverse of the
   lens Jacobian (dX, dY = sky direction change per pixel), and its brightness
   scales with the lens magnification. Sampling the stretched sky directly
   would smear stars into tangential dashes. */
vec3 starField(vec3 d, vec3 dX, vec3 dY) {
  vec3 col = vec3(0.0);
  float a11 = dot(dX, dX);
  float a12 = dot(dX, dY);
  float a22 = dot(dY, dY);
  float det = a11 * a22 - a12 * a12;
  float pa2 = uPixelAngle * uPixelAngle;
  if (det < pa2 * pa2 * 1e-6) return col;
  float invDet = 1.0 / det;
  // Unlensed sky solid angle per pixel over the lensed one
  float magnification = min(pa2 * inversesqrt(det), 4.0);
#if OCTAVES >= 3
  const int LAYERS = 3;
#else
  const int LAYERS = 2;
#endif
  for (int layer = 0; layer < LAYERS; layer++) {
    float scale = layer == 0 ? 78.0 : (layer == 1 ? 158.0 : 285.0);
    float threshold = layer == 0 ? 0.892 : (layer == 1 ? 0.938 : 0.962);
    vec3 p = d * scale;
    vec3 id = floor(p);
    float h = hash13(id + float(layer) * 23.7);
    if (h < threshold) continue;
    vec3 star = id + 0.18 + 0.64 * vec3(hash13(id + 1.3), hash13(id + 7.1), hash13(id + 3.7));
    vec3 skyOffset = (p - star) / scale;
    vec2 b = vec2(dot(dX, skyOffset), dot(dY, skyOffset));
    vec2 offsetPx = vec2(a22 * b.x - a12 * b.y, a11 * b.y - a12 * b.x) * invDet;
    // Clamp sigma >= pixel footprint so stars stay rock-steady during drift
    float sigma = max(0.045, uPixelAngle * scale * 0.72);
    float sigmaPx = sigma / (scale * uPixelAngle);
    float energy = min(1.0, 0.058 / sigma) * magnification;
    float mg = max((h - threshold) / (1.0 - threshold), 0.0);
    float mag = mg * mg;
    float twinkle = 0.84 + 0.16 * sin(uTime * (0.55 + h * 1.9) + h * 47.0);
    float spec = hash13(id + 5.9);
    // O/B blue-white -> A/F pure white -> G/K warm gold -> M soft coral
    vec3 tint = mix(vec3(0.64, 0.80, 1.0), vec3(0.97, 0.97, 1.0), smoothstep(0.0, 0.45, spec));
    tint = mix(tint, vec3(1.0, 0.86, 0.64), smoothstep(0.45, 0.82, spec));
    tint = mix(tint, vec3(1.0, 0.66, 0.48), smoothstep(0.82, 1.0, spec));
    float boost = layer == 0 ? 2.6 : (layer == 1 ? 1.85 : 1.15);
    // Stars sit at random depths in their cell; only those near the sky sphere show,
    // which keeps the field sparse and is unaffected by lensing
    float depthCell = dot(p - star, d);
    float profile = exp(-dot(offsetPx, offsetPx) / (sigmaPx * sigmaPx) - depthCell * depthCell / (sigma * sigma));
    col += tint * profile * (0.28 + boost * mag) * twinkle * energy;
  }
  return col;
}

/* Restrained, deep-space galactic dust & nebula veil bent behind the hole.
   Uses 2 snoise evaluations + trig warp instead of 4 full 3D simplex calls. */
vec3 nebula(vec3 d) {
#if OCTAVES >= 3
  // Pre-normalised tilted galactic plane normal (-0.34, 0.86, 0.38)
  const vec3 galNormal = vec3(-0.340148, 0.860374, 0.380165);
  float bn = dot(d, galNormal) * 2.55;
  float band = exp(-(bn * bn));
  vec3 drift = vec3(0.0, 0.0, uTime * 0.003);
  float tw = sin(d.x * 3.1 + d.y * 2.4 + uTime * 0.004) * cos(d.z * 2.8 - d.x * 1.7);
  float n1 = snoise(d * 2.3 + vec3(tw * 0.42) + drift);
  float n2 = snoise(d * 4.8 - vec3(tw * 0.35, 2.1, 1.4));
  float m = smoothstep(-0.22, 0.86, n1 * 0.62 + n2 * 0.38);
  float dust = smoothstep(-0.15, 0.55, n2 * 0.7 - n1 * 0.45);
  vec3 navy   = vec3(0.025, 0.042, 0.125);
  vec3 violet = vec3(0.115, 0.052, 0.220);
  vec3 cyan   = vec3(0.032, 0.105, 0.165);
  vec3 ember  = vec3(0.135, 0.038, 0.052);
  vec3 col = mix(navy, violet, m);
  col = mix(col, cyan, smoothstep(0.45, 0.92, n2) * 0.45);
  col = mix(col, ember, smoothstep(0.5, 0.96, n1) * (1.0 - band) * 0.32);
  float vis = (0.38 + 0.62 * band) * m * (1.0 - dust * 0.42);
  return col * vis * 0.26;
#else
  return vec3(0.02, 0.03, 0.08) * smoothstep(-0.2, 0.8, snoise(d * 2.0)) * 0.22;
#endif
}

void main() {
  vec3 rd = normalize(vDir);
  vec3 ro = uCamPos;
  float camR = length(ro);
  float introGlow = smoothstep(0.0, 0.25, uIntro);

  // Analytic, anti-aliased shadow edge (one pixel ≈ uPixelAngle · distance)
  float bImpact = length(cross(ro, rd));
  float pw = uPixelAngle * camR;
  float shadow = dot(ro, rd) < 0.0
    ? 1.0 - smoothstep(B_CRIT - pw, B_CRIT + pw, bImpact)
    : 0.0;

  vec3 emit = vec3(0.0);
  vec3 haze = vec3(0.0);
  vec3 hazeFront = vec3(0.0);
  float alpha = 0.0;
  float minR = 1e4;
  vec3 minP = vec3(1.0, 0.0, 0.0);
  bool open = true;
  vec3 outDir = rd;

  float bq = dot(ro, rd);
  float cq = dot(ro, ro) - uBound * uBound;
  float disc = bq * bq - cq;

  if (disc > 0.0 && -bq + sqrt(disc) > 0.0) {
    float tEnter = max(-bq - sqrt(disc), 0.0);
    vec3 p = ro + rd * tEnter;
    // Apply weak-field deflection accumulated from camera to sphere entry
    vec3 v = bendToward(p, rd, weakDeflection(ro, rd) - weakDeflection(p, rd));
    vec3 L = cross(p, v);
    float h2 = dot(L, L);

    // Hoist loop-invariant squared bounds and carry Verlet state across iterations
    // so r, invR, and acc are computed once per step instead of twice.
    float pMinSq = (R_PHOTON * 1.15) * (R_PHOTON * 1.15);
    float rOutSq = uRingOuter * uRingOuter;
    float maxCoronaR = uDiskOuter * 1.26;
    float maxCoronaRSq = maxCoronaR * maxCoronaR;
    float minCoronaRSq = (uDiskInner * 0.72) * (uDiskInner * 0.72);
    float r2 = dot(p, p);
    float invR = inversesqrt(max(r2, 1e-4));
    float r = r2 * invR;
    float invR2 = invR * invR;
    vec3 acc = -1.5 * h2 * p * (invR2 * invR2 * invR);
    // Affine path length from the camera; scales the beam's pixel footprint
    float travel = tEnter;

    for (int i = 0; i < MAX_STEPS; i++) {
      // Curvature-aware step: razor-tight near the photon sphere (r <= 4.2),
      // progressively wider out in weak-field space to save wasted ray steps
      float dt = clamp(0.082 * max(r - 0.55, 0.35) + 0.052 * max(r - 4.2, 0.0), 0.032, 2.3);

      // Velocity Verlet reusing carried (r, acc) from previous step
      vec3 pn = p + v * dt + 0.5 * acc * dt * dt;
      float rn2 = dot(pn, pn);
      float invRn = inversesqrt(max(rn2, 1e-4));
      float rn = rn2 * invRn;
      float invRn2 = invRn * invRn;
      vec3 accN = -1.5 * h2 * pn * (invRn2 * invRn2 * invRn);
      vec3 vn = v + 0.5 * (acc + accN) * dt;

      // Sample every midplane crossing for primary, far-side lensed arch & higher-order images
      if (p.y * pn.y <= 0.0 && abs(p.y - pn.y) > 1e-6) {
        // One Newton step on the Verlet parabola y(τ) = p.y + v.y τ + ½ a.y τ²
        // moves the crossing onto the curved ray instead of the chord between steps
        float tau = dt * clamp(p.y / (p.y - pn.y), 0.0, 1.0);
        float yT = p.y + (v.y + 0.5 * acc.y * tau) * tau;
        float dyT = v.y + acc.y * tau;
        dyT = abs(dyT) < 1e-4 ? (dyT < 0.0 ? -1e-4 : 1e-4) : dyT;
        tau = clamp(tau - yT / dyT, 0.0, dt);
        vec3 hit = p + (v + 0.5 * acc * tau) * tau;
        float rh2 = dot(hit.xz, hit.xz);
        if (rh2 > pMinSq && rh2 < rOutSq) {
          float rh = sqrt(rh2);
          vec3 dir = normalize(v + acc * tau);
          // Beam width grows with distance; strongly bent rays form demagnified
          // images, and grazing incidence smears the beam across the disk
          float bend = acos(clamp(dot(rd, dir), -1.0, 1.0));
          float footprint = uPixelAngle * (travel + tau)
                          * exp(1.1 * max(bend - 0.5, 0.0))
                          * inversesqrt(max(abs(dir.y), 0.05));
          // Shift to corrugated slab surface y = h(r, φ) without atan/cos/sin
          float h = diskHeight(rh, hit.xz / rh, log(max(rh, 1.0)));
          hit += dir * clamp(h * dir.y / (dir.y * dir.y + 1.2e-3), -1.15, 1.15);
          vec4 disk = sampleDisk(hit, dir, length(hit.xz), footprint);
          emit += (1.0 - alpha) * disk.rgb;
          alpha += (1.0 - alpha) * disk.a;
        }
      }

      // Flared volumetric ionized plasma corona hugging the accretion disk
      // Skips length() when outside the vertical envelope and replaces per-step
      // 3D snoise + atan with a zero-snoise rotated harmonic swirl.
      if (alpha < 0.92 && abs(pn.y) < 2.9) {
        float rxz2 = dot(pn.xz, pn.xz);
        if (rxz2 > minCoronaRSq && rxz2 < maxCoronaRSq) {
          float invRxz = inversesqrt(max(rxz2, 1e-4));
          float rxz = rxz2 * invRxz;
          float thick = 0.14 + 0.088 * rxz;
          float pyNorm = pn.y / thick;
          float vProfile = exp(-(pyNorm * pyNorm));
          float rInFade = smoothstep(uDiskInner * 0.72, uDiskInner * 1.48, rxz);
          float rOutFade = 1.0 - smoothstep(uDiskOuter * 0.72, maxCoronaR, rxz);
          float rfRatio = uDiskInner / max(rxz, uDiskInner * 0.9);
          float radialFall = rfRatio * sqrt(rfRatio);
          float envBase = vProfile * rInFade * rOutFade * radialFall;
          if (envBase > 0.015) {
            float cPhase = -uOrbit * invSqrtCube(max(rxz, 2.0)) * uSpinTime * 0.18 + rxz * 0.22;
            float cc = cos(cPhase);
            float cs = sin(cPhase);
            vec2 dirXZ = pn.xz * invRxz;
            vec2 rotXZ = vec2(dirXZ.x * cc - dirXZ.y * cs, dirXZ.x * cs + dirXZ.y * cc);
            float swirl = sin(rotXZ.x * 3.1 + rotXZ.y * 2.2 + pn.y * 1.4 + uTime * 0.08)
                        * cos(rotXZ.y * 3.7 - rotXZ.x * 1.9 + uTime * 0.06);
            float coronaNoise = 0.72 + 0.56 * smoothstep(-0.6, 0.7, swirl);
            float hazeDensity = envBase * coronaNoise;
            vec3 dirH = normalize(vn);
            vec3 tangH = vec3(-dirXZ.y, 0.0, dirXZ.x);
            float gH = redshiftFactor(rxz, orbitalBeta(rxz) * uSpinDir, dot(tangH, -dirH));
            float rNormH = clamp((rxz - uDiskInner) / max(uDiskOuter - uDiskInner, 1e-3), 0.0, 1.0);
            float vertCool = smoothstep(0.18, 1.45, abs(pyNorm));
            vec3 warmH = temperatureColor(diskTemperature(max(rxz, uDiskInner * 1.12), uDiskInner) * gH);
            vec3 coolH = ionizedColor(clamp(0.28 + 0.65 * rNormH, 0.0, 1.0));
            vec3 hazeCol = mix(warmH, coolH, clamp(0.10 + 0.52 * rNormH + 0.28 * vertCool, 0.0, 0.78));
            float gcH = clamp(gH, 0.5, 1.6);
            float gPow = gcH * gcH;
            vec3 dHaze = (1.0 - alpha) * dt * hazeCol * hazeDensity * gPow * 0.052;
            // Near-side equatorial plasma feathers smoothly in front of the dark shadow
            if (dot(pn, ro) > 0.0 && rxz > uDiskInner * 0.85 && abs(pyNorm) < 1.45) {
              hazeFront += dHaze * 0.72;
            } else {
              haze += dHaze;
            }
          }
        }
      }

      v = vn;
      p = pn;
      r = rn;
      acc = accN;
      travel += dt;
      if (rn < minR) { minR = rn; minP = pn; }
      if (rn < R_HORIZON * 1.02) { open = false; break; }
      if (rn > uBound && dot(pn, v) > 0.0) break;
      if (alpha > 0.985) { open = false; break; }
    }

    // Out of steps while still orbiting close in: treat as captured
    if (r < 2.0 * R_PHOTON) open = false;
    vec3 vd = normalize(v);
    outDir = bendToward(p, vd, weakDeflection(p, vd));
  } else {
    outDir = bendToward(ro, rd, weakDeflection(ro, rd));
  }

  // Dual-layer photon / Einstein ring: razor-sharp white-gold caustic rim
  // plus a whisper-soft cyan-violet outer gravitational diffraction halo.
  vec3 ring = vec3(0.0);
  if (open && minR < 2.2 * R_PHOTON) {
    float x = max(minR - R_PHOTON, 0.0);
    float coreRim = exp(-x * 34.0);
    float haloRim = exp(-x * 11.5) * 0.28;
    vec3 tangent = normalize(vec3(-minP.z, 0.0, minP.x) + vec3(1e-5, 0.0, 0.0));
    float side = dot(tangent, -rd) * uSpinDir;
    vec3 rimCol = temperatureColor(1.06 + 0.30 * side);
    rimCol = mix(rimCol, vec3(0.76, 0.91, 1.0), smoothstep(0.25, 0.95, side) * 0.32);
    vec3 diffCol = mix(vec3(0.86, 0.28, 0.16), vec3(0.42, 0.56, 1.0), 0.5 + 0.5 * side);
    // Clumpy disk light feeding the ring makes it uneven along its circumference
    float clumps = 0.78 + 0.34 * snoise(normalize(minP) * 2.4 + vec3(0.0, uTime * 0.045, 0.0));
    float pulse = 0.94 + 0.06 * sin(uTime * 0.48 + atan(minP.z, minP.x));
    ring = (rimCol * coreRim + diffCol * haloRim) * (1.0 + 0.48 * side) * (1.0 - alpha * 0.65)
         * pulse * clumps * PHOTON_RING_GAIN;
  }

  // Subtle analytic anti-aliased photon highlight hugging the outer shadow edge
  if (dot(ro, rd) < 0.0) {
    float dCrit = bImpact - B_CRIT;
    if (dCrit > -pw) {
      float edgeWidth = max(pw * 1.4, 0.022);
      float edgeT = max(dCrit, 0.0) / edgeWidth;
      float edgePow = edgeT > 0.0 ? exp2(1.35 * log2(edgeT)) : 0.0;
      float edgeGlow = exp(-edgePow) * smoothstep(-pw, pw * 0.45, dCrit);
      vec3 crossAxis = normalize(cross(ro, rd) + vec3(1e-5));
      float rimSide = clamp(-crossAxis.y * uSpinDir, -1.0, 1.0);
      vec3 edgeCol = mix(vec3(1.0, 0.80, 0.44), vec3(0.92, 0.96, 1.0), 0.5 + 0.5 * rimSide);
      ring += edgeCol * edgeGlow * (1.0 - alpha * 0.72) * (0.48 + 0.28 * rimSide);
    }
  }

  // Captured rays carry only foreground plasma light: the singularity stays pure black
  vec3 light = emit + (haze * (1.0 - shadow * 0.97) + hazeFront + ring) * uGlow * introGlow;

  if (uThemeMode < 0.5) {
    // Derivatives must be taken in uniform control flow, before the branches below
    vec3 skyDx = dFdx(outDir);
    vec3 skyDy = dFdy(outDir);
    if (open) {
      float pass = (1.0 - alpha) * (1.0 - shadow);
      if (pass > 0.01) {
        light += (starField(outDir, skyDx, skyDy) + nebula(outDir)) * pass;
      }
    }
    if (uHdr > 0.5) {
      // Bloom pipeline tone-maps, adds optical dispersion, dithers & fades downstream.
      // Alpha carries horizon coverage so the singularity remains opaque jet black.
      gl_FragColor = vec4(light, shadow);
    } else {
      vec3 tm = filmicTonemap(light * uExposure);
      tm = max(tm + (hash12(gl_FragCoord.xy) - 0.5) / 255.0, 0.0);
      tm *= uFade;
      float a = clamp(max(maxc(tm), shadow), 0.0, 1.0);
      gl_FragColor = vec4(min(tm, vec3(a)), a);
    }
  } else {
    // Light theme: same ray-traced plasma rendered as rich astrophysical ink on pale paper
    float peak = maxc(light);
    float ink = pow(1.0 - exp(-peak * uExposure * 1.48), 1.08) * uFade;
    vec3 hue = light / max(peak, 1e-4);
    float whiteness = min(hue.r, min(hue.g, hue.b));
    vec3 inkCol = mix(hue * 0.80, vec3(0.58, 0.24, 0.06), smoothstep(0.68, 0.96, whiteness));
    inkCol += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
    float a = ink + (1.0 - ink) * shadow * uShadowFade;
    gl_FragColor = vec4(max(inkCol, 0.0) * ink, a);
  }
}
`;

/* ── Bloom pipeline: selective HDR pass, dual-filter blur, filmic composite ─ */

/** Shared full-screen triangle vertex pass (computes UV without a buffer attribute) */
export const postVertex = /* glsl */ `
varying highp vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Soft-knee bright pass + 5-tap dual-filter downsample (first bloom level) */
export const bloomPrefilterFragment = /* glsl */ `
precision mediump float;
uniform sampler2D tDiffuse;
uniform vec2 uTexel;
uniform float uExposure;
uniform float uThreshold;
uniform float uKnee;
varying highp vec2 vUv;

vec3 prefilter(vec3 c) {
  vec3 e = c * uExposure;
  float br = max(e.r, max(e.g, e.b));
  float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  float contrib = max(soft, br - uThreshold) / max(br, 1e-4);
  return e * contrib;
}

void main() {
  vec2 h = uTexel;
  vec3 sum = prefilter(texture2D(tDiffuse, vUv).rgb) * 4.0;
  sum += prefilter(texture2D(tDiffuse, vUv + vec2(-h.x, -h.y)).rgb);
  sum += prefilter(texture2D(tDiffuse, vUv + vec2( h.x, -h.y)).rgb);
  sum += prefilter(texture2D(tDiffuse, vUv + vec2(-h.x,  h.y)).rgb);
  sum += prefilter(texture2D(tDiffuse, vUv + vec2( h.x,  h.y)).rgb);
  gl_FragColor = vec4(sum / 8.0, 1.0);
}
`;

/** Dual-filter downsample (Kawase) */
export const bloomDownFragment = /* glsl */ `
precision mediump float;
uniform sampler2D tDiffuse;
uniform vec2 uTexel;
varying highp vec2 vUv;

void main() {
  vec2 h = uTexel;
  vec3 sum = texture2D(tDiffuse, vUv).rgb * 4.0;
  sum += texture2D(tDiffuse, vUv + vec2(-h.x, -h.y)).rgb;
  sum += texture2D(tDiffuse, vUv + vec2( h.x, -h.y)).rgb;
  sum += texture2D(tDiffuse, vUv + vec2(-h.x,  h.y)).rgb;
  sum += texture2D(tDiffuse, vUv + vec2( h.x,  h.y)).rgb;
  gl_FragColor = vec4(sum / 8.0, 1.0);
}
`;

/** Dual-filter tent upsample, blended additively onto the larger level */
export const bloomUpFragment = /* glsl */ `
precision mediump float;
uniform sampler2D tDiffuse;
uniform vec2 uTexel;
varying highp vec2 vUv;

void main() {
  vec2 h = uTexel;
  vec3 sum = texture2D(tDiffuse, vUv + vec2(-h.x * 2.0, 0.0)).rgb;
  sum += texture2D(tDiffuse, vUv + vec2(-h.x,  h.y)).rgb * 2.0;
  sum += texture2D(tDiffuse, vUv + vec2(0.0,  h.y * 2.0)).rgb;
  sum += texture2D(tDiffuse, vUv + vec2( h.x,  h.y)).rgb * 2.0;
  sum += texture2D(tDiffuse, vUv + vec2( h.x * 2.0, 0.0)).rgb;
  sum += texture2D(tDiffuse, vUv + vec2( h.x, -h.y)).rgb * 2.0;
  sum += texture2D(tDiffuse, vUv + vec2(0.0, -h.y * 2.0)).rgb;
  sum += texture2D(tDiffuse, vUv + vec2(-h.x, -h.y)).rgb * 2.0;
  gl_FragColor = vec4(sum / 12.0, 1.0);
}
`;

/** Final composite: subtle lens dispersion + atmospheric bloom + filmic grade */
export const bloomCompositeFragment = /* glsl */ `
precision mediump float;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform float uExposure;
uniform float uStrength;
uniform float uFade;
uniform float uAspect;
uniform float uGlow;
varying highp vec2 vUv;

${GLSL_TONEMAP}

float maxc(vec3 c) { return max(c.r, max(c.g, c.b)); }

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec4 scene = texture2D(tScene, vUv);
  vec3 base = scene.rgb * uExposure;
  float scenePeak = maxc(base);

  // Subtle optical chromatic aberration strictly on luminous fringes away from center
  vec2 fromCenter = vUv - 0.5;
  vec2 aspectVec = vec2(fromCenter.x * uAspect, fromCenter.y);
  float r2 = dot(aspectVec, aspectVec);
  float caAmt = clamp(r2 * 0.0022, 0.0, 0.0014) * smoothstep(0.35, 1.45, scenePeak) * (1.0 - scene.a);
  if (caAmt > 0.0001) {
    vec2 shift = fromCenter * caAmt * 2.0;
    float rCh = texture2D(tScene, clamp(vUv + shift, 0.0, 1.0)).r * uExposure;
    float bCh = texture2D(tScene, clamp(vUv - shift, 0.0, 1.0)).b * uExposure;
    base.r = mix(base.r, rCh, 0.65);
    base.b = mix(base.b, bCh, 0.65);
  }

  // Suppress bloom inside the empty dark shadow while letting the bright foreground
  // accretion ribbon crossing in front of the singularity feather smoothly with zero seam.
  float shadowSuppress = scene.a * (1.0 - smoothstep(0.015, 0.38, scenePeak));
  vec3 bloom = texture2D(tBloom, vUv).rgb * (1.0 - shadowSuppress * 0.72);
  // Whisper-soft cool atmospheric scatter on the faintest outer bloom halo
  float bloomPeak = maxc(bloom);
  vec3 scatterTint = mix(vec3(0.76, 0.68, 1.06), vec3(1.03, 0.99, 0.95), smoothstep(0.08, 0.95, bloomPeak));
  bloom *= scatterTint;

  vec3 hdr = base + bloom * uStrength * (0.86 + 0.14 * uGlow);
  vec3 tm = filmicTonemap(hdr);
  tm = max(tm + (hash12(gl_FragCoord.xy) - 0.5) / 255.0, 0.0);
  tm *= uFade;
  // Keep the event horizon fully opaque so the center remains intensely black
  float a = clamp(max(maxc(tm), scene.a), 0.0, 1.0);
  gl_FragColor = vec4(min(tm, vec3(a)), a);
}
`;

/* ── Dust: lensed, multi-spectrum GPU particles & plasma embers ─────────── */

export const dustVertex = /* glsl */ `
uniform float uTime;
uniform float uSpinTime;
uniform float uIntro;
uniform float uSpinDir;
uniform float uFade;
uniform float uHdr;
uniform float uThemeMode;
uniform float uOrbit;
uniform float uSize;
uniform float uPixelRatio;
uniform vec2 uResolution;
uniform float uDiskInner;
uniform float uDiskOuter;
uniform vec3 uMouse;
uniform float uMouseInfluence;

attribute float aRadius;
attribute float aAngle;
attribute float aIncl;
attribute float aNode;
attribute float aScale;
attribute float aBrightness;
attribute float aPhase;
attribute float aLayer;
attribute float aTrail;

varying vec3 vColor;
varying float vAlpha;
varying vec2 vStreakDir;
varying float vStretch;

${GLSL_PHYSICS}
${GLSL_PALETTE}

vec3 orbitPosition(float r, float ang, float incl, float node) {
  vec3 p = vec3(cos(ang) * r, 0.0, sin(ang) * r);
  float ci = cos(incl);
  float si = sin(incl);
  p = vec3(p.x, -p.z * si, p.z * ci);
  float cn = cos(node);
  float sn = sin(node);
  return vec3(p.x * cn + p.z * sn, p.y, -p.x * sn + p.z * cn);
}

/* Point-lens mapping in view space (rs = 1): θ' = (θ + √(θ² + 4θE²)) / 2.
   hidden → 1 when the image would still fall inside the shadow. */
vec3 lensView(vec3 P, vec3 H, out float hidden) {
  float dp = length(P);
  float dh = length(H);
  vec3 nP = P / max(dp, 1e-4);
  vec3 nH = H / max(dh, 1e-4);
  float cosT = clamp(dot(nP, nH), -1.0, 1.0);
  float theta = acos(cosT);
  float thetaE2 = 2.0 * max(dp - dh, 0.0) / max(dp * dh, 1e-4);
  float thetaL = 0.5 * (theta + sqrt(theta * theta + 4.0 * thetaE2));
  vec3 perp = nP - nH * cosT;
  float pl = length(perp);
  perp = pl > 1e-5 ? perp / pl : normalize(cross(nH, vec3(0.0, 1.0, 0.0)));
  float shadowAngle = B_CRIT / max(dh, 1e-4);
  float behind = smoothstep(0.0, 1.0, dp - dh);
  hidden = behind * (1.0 - smoothstep(shadowAngle * 0.95, shadowAngle * 1.25, thetaL));
  return (nH * cos(thetaL) + perp * sin(thetaL)) * dp;
}

void main() {
  float halo = aLayer;

  // Disk dust slowly spirals inward and respawns; halo dust drifts on inclined orbits
  float life = fract(uTime * mix(0.011, 0.0036, halo) + aPhase);
  float r = aRadius * mix(1.0, 0.70, life * (1.0 - halo));
  float rc = max(r, 2.0);
  float omega = uOrbit * (inversesqrt(rc) / rc) * mix(1.0, 0.48, halo);
  float ang = aAngle + uSpinTime * omega;

  vec3 pos = orbitPosition(r, ang, aIncl, aNode);
  pos.y += sin(uTime * 0.46 + aPhase * 6.2831) * 0.0045 * r * r * (1.0 - halo);

  // Cursor pushes nearby disk dust aside (disk plane, y = 0)
  if (uMouseInfluence > 0.0 && dot(uMouse.xz, uMouse.xz) > 0.0225) {
    vec2 away = pos.xz - uMouse.xz;
    float dist = length(away);
    float falloff = 1.0 - smoothstep(0.0, 4.5, dist);
    float guard = smoothstep(uDiskInner * 1.2, uDiskInner * 2.5, length(pos.xz));
    pos.xz += normalize(away + 1e-5) * falloff * falloff * 1.3 * guard * uMouseInfluence;
  }

  vec3 H = (viewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  float hidden;
  vec3 P = lensView(mv.xyz, H, hidden);
  vec4 clip = projectionMatrix * vec4(P, 1.0);
  gl_Position = clip;

  float depth = max(-P.z, 0.5);
  float size = uSize * aScale * uPixelRatio * 62.0 / depth;
  size = min(size, 28.0 * uPixelRatio);

  // Fast inner plasma embers leave silky tapered trails along their Keplerian orbits
  vStreakDir = vec2(1.0, 0.0);
  vStretch = 1.0;
  if (aTrail > 0.5) {
    vec3 prev = orbitPosition(r, ang - omega * 0.46 * uSpinDir, aIncl, aNode);
    float hiddenPrev;
    vec3 Pp = lensView((modelViewMatrix * vec4(prev, 1.0)).xyz, H, hiddenPrev);
    vec4 clipPrev = projectionMatrix * vec4(Pp, 1.0);
    vec2 delta = (clip.xy / max(clip.w, 1e-4) - clipPrev.xy / max(clipPrev.w, 1e-4)) * 0.5 * uResolution;
    float len = length(delta);
    if (len > 1e-3) {
      vStreakDir = delta / len;
      vStretch = clamp(len / max(size, 1.0), 1.0, 8.0);
    }
  }
  gl_PointSize = max(size * vStretch, 1.0);

  float rn = clamp((r - uDiskInner) / max(uDiskOuter - uDiskInner, 1e-3), 0.0, 1.0);
  float lifeFade = mix(
    smoothstep(0.0, 0.14, life) * (1.0 - smoothstep(0.78, 1.0, life)),
    0.72 + 0.28 * sin(uTime * 0.65 + aPhase * 42.0),
    halo
  );
  // Disk dust vanishes before its inward drift crosses the ISCO, so no motes
  // lens into the gap between the disk's inner edge and the shadow
  float plunge = mix(smoothstep(uDiskInner, uDiskInner * 1.12, r), 1.0, halo);
  float nearFade = smoothstep(3.0, 11.0, depth);
  float farFade = 1.0 - smoothstep(48.0, 78.0, depth);
  float reveal = mix(1.0 - smoothstep(uIntro * 1.3 - 0.25, uIntro * 1.3, rn), 1.0, halo);
  float introFade = smoothstep(0.05, 0.3, uIntro);

  // In HDR mode the bloom composite applies the fade; avoid fading twice here
  vAlpha = aBrightness * lifeFade * plunge * nearFade * farFade * reveal * introFade
         * (1.0 - hidden) * mix(1.0, 0.52, halo) * mix(uFade, 1.0, uHdr);

  // Inner sparks burn white-gold/fiery-orange; outer ionized motes shift violet/blue/cyan
  vec3 warmCol = temperatureColor(diskTemperature(max(r, uDiskInner * 1.15), uDiskInner) * (0.95 + 0.25 * aTrail));
  vec3 coolCol = ionizedColor(clamp(0.25 + 0.72 * fract(aPhase * 3.17), 0.0, 1.0));
  vec3 diskCol = mix(warmCol, coolCol, smoothstep(0.58, 1.08, rn) * 0.78);
  vec3 haloCol = mix(vec3(0.78, 0.86, 1.0), coolCol, 0.42);
  haloCol = mix(haloCol, vec3(1.0, 0.78, 0.54), step(0.78, aPhase) * 0.55);

  vec3 col = mix(diskCol, haloCol, halo);
  // Subtle HDR lift on rare bright inner sparks so they delicately trigger bloom
  float sparkBoost = mix(1.0 + aTrail * 0.65 * (1.0 - rn * 0.5), 1.0, halo);
  col *= mix(sparkBoost, 1.0, uThemeMode);
  // Light theme: deep ink grains instead of glowing motes
  vColor = mix(col, col * 0.52, uThemeMode);
}
`;

export const dustFragment = /* glsl */ `
precision highp float;
uniform float uThemeMode;

varying vec3 vColor;
varying float vAlpha;
varying vec2 vStreakDir;
varying float vStretch;

void main() {
  vec2 q = gl_PointCoord - 0.5;
  q.y = -q.y;
  vec2 perp = vec2(-vStreakDir.y, vStreakDir.x);
  float along = dot(q, vStreakDir);
  float across = dot(q, perp) * vStretch;
  float d = length(vec2(along, across)) * 2.0;
  if (d > 1.0) discard;

  // Trails taper cleanly from a luminous head to a wispy tail
  float taper = vStretch > 1.01 ? mix(0.18, 1.0, smoothstep(-0.5, 0.45, along)) : 1.0;

  if (uThemeMode > 0.5) {
    float grain = smoothstep(1.0, 0.42, d);
    gl_FragColor = vec4(vColor, grain * vAlpha * taper * 0.85);
  } else {
    float core = exp(-d * d * 9.5);
    float glow = exp(-d * d * 2.4) * 0.34;
    gl_FragColor = vec4(vColor, (core + glow) * vAlpha * taper);
  }
}
`;

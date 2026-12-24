/**
 * GLSL for the black hole background.
 *
 * Core: a full-screen pass that integrates light rays through a Schwarzschild
 * metric (units of rs = 1). Lensing of the disk, the photon ring and the
 * shadow emerge from the ray paths rather than from painted gradients.
 *
 * Dust: GPU point sprites whose apparent position is bent with the
 * point-lens equation, so particles behind the hole slide around it.
 *
 * This is a real-time approximation, not full GR radiative transfer: rays are
 * integrated with a fixed step budget, the disk is a thin slab with a
 * Novikov-Thorne-like temperature profile, and temperature maps to colour
 * through an artistic warm palette rather than a true blackbody spectrum.
 */

import { SCHWARZSCHILD } from "./config";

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
  float edge = max(1.0 - sqrt(rIn / r), 0.0);
  return pow(r / rPeak, -0.75) * pow(7.0 * edge, 0.25);
}

/* Circular-orbit speed measured by a local static observer: v = √(M / (r - 2M)).
   Equals c/2 at the ISCO; gas inside the ISCO is not part of the emitting disk. */
float orbitalBeta(float r) {
  return sqrt(BH_MASS / (max(r, R_ISCO) - 2.0 * BH_MASS));
}

/* Observed / emitted frequency for disk gas seen by a distant observer:
   special-relativistic Doppler factor times the static gravitational redshift.
   cosTheta is between the gas velocity and the photon's direction of travel. */
float redshiftFactor(float r, float beta, float cosTheta) {
  float gamma = inversesqrt(max(1.0 - beta * beta, 1e-4));
  float doppler = 1.0 / (gamma * (1.0 - beta * cosTheta));
  return doppler * sqrt(max(1.0 - 2.0 * BH_MASS / r, 0.0));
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
 * Artistic temperature → colour map, keyed on observed temperature relative to
 * the disk's peak (1.0). Hot gas reads warm-white, cooling through gold and
 * amber to deep reddish-orange.
 */
const GLSL_PALETTE = /* glsl */ `
vec3 temperatureColor(float t) {
  vec3 c = vec3(0.5, 0.12, 0.04);
  c = mix(c, vec3(0.9, 0.34, 0.09), smoothstep(0.3, 0.55, t));
  c = mix(c, vec3(1.0, 0.55, 0.18), smoothstep(0.55, 0.78, t));
  c = mix(c, vec3(1.0, 0.76, 0.42), smoothstep(0.76, 0.98, t));
  c = mix(c, vec3(1.0, 0.93, 0.8), smoothstep(0.98, 1.35, t));
  return c;
}
`;

/**
 * Per-channel ACES burns bright gas straight to white; blending it with a
 * hue-preserving curve keeps the gold saturated while the ISCO still whitens.
 */
export const GLSL_TONEMAP = /* glsl */ `
vec3 acesFit(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 filmicTonemap(vec3 c) {
  float peak = max(c.r, max(c.g, c.b));
  vec3 huePreserved = c * (acesFit(vec3(peak)).r / max(peak, 1e-4));
  return mix(huePreserved, acesFit(c), 0.5);
}
`;

/* ── Core: ray-traced horizon, lensed disk, photon ring, stars ─────────── */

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

varying vec3 vDir;

#define FLOW_PERIOD 9.0
// Disk half-thickness over radius; sets the slab's vertical corrugation
#define DISK_ASPECT 0.018
// Vertical optical depth scale of the densest plasma
#define DISK_TAU 0.6
// Artistic emission scale: maps normalised flux into the HDR range
#define DISK_EMISSION 3.2
// Residual photon-ring light for orbits the step budget cannot resolve
#define PHOTON_RING_GAIN 0.85
// Outer ringlets: optical depth scale and artistic emission scale
#define RING_TAU 0.012
#define RING_EMISSION 2.5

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

float fbm(vec3 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < OCTAVES; i++) {
    sum += amp * snoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    amp *= 0.5;
  }
  return sum;
}

float maxc(vec3 c) { return max(c.r, max(c.g, c.b)); }

/* Weak-field deflection (2rs/b in total) still owed between pos and infinity
   for a straight ray leaving pos along dir. */
float weakDeflection(vec3 pos, vec3 dir) {
  float b = length(cross(pos, dir));
  return (1.0 - dot(pos, dir) / length(pos)) / max(b, 1e-3);
}

vec3 bendToward(vec3 pos, vec3 dir, float amount) {
  vec3 c = pos - dir * dot(pos, dir);
  float l = length(c);
  if (l < 1e-4) return dir;
  return normalize(dir - (c / l) * amount);
}

/* Plasma field in polar disk coordinates: x = density structure, y = thermal hotspots.
   log(r) keeps structure scale-invariant, the spiral winding follows the shear,
   and a slow domain warp keeps filaments organic instead of tiled. */
vec2 plasma(float a, float r) {
  float spiral = a + 1.55 * log(max(r, 1.0));
  vec2 cs = vec2(cos(spiral), sin(spiral));
  float lr = log(r);
  float inflow = uTime * 0.04;

  vec3 wp = vec3(cs * 1.3, lr * 0.8 + inflow * 0.5 + uTime * 0.012);
  vec2 warp = vec2(snoise(wp), snoise(wp + vec3(5.2, 1.3, 2.8)));

  float broad = fbm(vec3(cs * 2.6 + warp * 0.35, lr * 1.15 + inflow + warp.x * 0.25));
  float fine = snoise(vec3(vec2(cos(a), sin(a)) * 5.2 + warp * 0.4, lr * 2.4 + inflow * 2.5));
  float hot = snoise(vec3(cs * 1.4 + warp * 0.6, lr * 0.9 + uTime * 0.02 + 7.0));
  return vec2(broad * 0.72 + fine * 0.28, smoothstep(0.25, 0.85, hot));
}

/* Thin-disk surface height: a slow, low-amplitude corrugation (h ≪ r) */
float diskHeight(float r, float phi) {
  vec2 cs = vec2(cos(phi), sin(phi));
  return DISK_ASPECT * r * snoise(vec3(cs * 1.7, log(r) * 1.3 + uTime * 0.015));
}

/* Optical depth of one faint dusty ringlet beyond the disk. Each ring orbits
   at the Keplerian pattern speed of its radius, in the disk's direction. */
float ringDensity(float r, float phi, float radius, float width, float seed) {
  float band = exp(-pow((r - radius) / width, 2.0));
  if (band < 0.002) return 0.0;
  float a = phi - uOrbit * pow(radius, -1.5) * uSpinTime;
  vec2 cs = vec2(cos(a), sin(a));
  float clumps = snoise(vec3(cs * 2.2, seed)) * 0.7 + snoise(vec3(cs * 6.5, seed + 4.0)) * 0.3;
  return band * (0.35 + 0.65 * smoothstep(-0.4, 0.7, clumps));
}

/* Outer violet, blue and cyan ringlets, lensed, beamed and slab-shaded like the disk */
vec4 sampleRings(float r, float phi, float g, float slab) {
  float t1 = ringDensity(r, phi, uDiskOuter * 1.1, 0.12, 3.0) * slab * RING_TAU;
  float t2 = ringDensity(r, phi, uDiskOuter * 1.33, 0.22, 11.0) * slab * RING_TAU * 0.56;
  float t3 = ringDensity(r, phi, uDiskOuter * 1.55, 0.4, 19.0) * slab * RING_TAU * 0.31;
  vec3 c = vec3(1.0) - exp(-vec3(t1, t2, t3));
  vec3 col = vec3(0.66, 0.44, 1.0) * c.x + vec3(0.3, 0.5, 1.0) * c.y + vec3(0.36, 0.82, 0.95) * c.z;
  float fade = smoothstep(0.6, 1.0, uIntro);
  float alpha = 1.0 - (1.0 - c.x) * (1.0 - c.y) * (1.0 - c.z);
  return vec4(col * RING_EMISSION * g * g * g * fade, alpha * fade);
}

/* Emission (rgb) and opacity (a) where a ray passes through the disk slab
   or the outer ringlets. rayDir is the backward-traced ray, so photons
   travel along -rayDir. */
vec4 sampleDisk(vec3 p, vec3 rayDir) {
  float r = length(p.xz);
  if (r < uDiskInner || r > uRingOuter) return vec4(0.0);

  float phi = atan(p.z, p.x);
  vec3 tangent = vec3(-p.z, 0.0, p.x) / r;
  float beta = orbitalBeta(r) * uSpinDir;
  float g = redshiftFactor(r, beta, dot(tangent, -rayDir));
  // Grazing rays cross more material, so τ grows as 1/|cos i|
  float slab = 1.0 / max(abs(rayDir.y), 0.08);

  if (r > uDiskOuter) return sampleRings(r, phi, g, slab);

  float rn = (r - uDiskInner) / (uDiskOuter - uDiskInner);

  // Keplerian shear with two cross-faded flow phases, so the texture never winds up
  float omega = uOrbit * pow(r, -1.5);
  float s = uSpinTime / FLOW_PERIOD;
  float f1 = fract(s);
  float f2 = fract(s + 0.5);
  float w = 1.0 - abs(2.0 * f1 - 1.0);
  vec2 n1 = plasma(phi - omega * f1 * FLOW_PERIOD, r);
  vec2 n2 = plasma(phi - omega * f2 * FLOW_PERIOD + 2.1, r);
  vec2 n = (n1 * w + n2 * (1.0 - w)) / sqrt(w * w + (1.0 - w) * (1.0 - w));

  float outerEdge = 1.0 - smoothstep(uDiskOuter * 0.5, uDiskOuter, r);
  float fil = smoothstep(-0.18, 0.62, n.x);
  float lanes = smoothstep(-0.9, -0.08, n.x);
  float density = outerEdge * pow(uDiskInner / r, 0.6) * (0.24 + 1.7 * fil * fil * fil) * lanes;

  // Local dissipation: dense filaments and hotspots run hotter than the mean profile
  float heat = (0.7 + 0.6 * fil) * (1.0 + 0.8 * clamp(n.y, 0.0, 1.0));
  float tEmit = diskTemperature(r, uDiskInner) * pow(heat, 0.25);

  // Observed colour temperature shifts with g; I_ν/ν³ invariance boosts intensity by g³
  vec3 col = temperatureColor(g * tEmit);
  float tE2 = tEmit * tEmit;
  float source = tE2 * tE2 * g * g * g * DISK_EMISSION;

  // Slab radiative transfer through the plasma
  float coverage = 1.0 - exp(-DISK_TAU * density * slab);

  // Intro: the disk ignites at the ISCO and unrolls outward
  float reveal = 1.0 - smoothstep(uIntro * 1.35 - 0.3, uIntro * 1.35, rn);

  return vec4(col * source * coverage * reveal, min(coverage, 0.94) * reveal);
}

vec3 starField(vec3 d) {
  vec3 col = vec3(0.0);
  for (int layer = 0; layer < 2; layer++) {
    float scale = layer == 0 ? 90.0 : 190.0;
    float threshold = layer == 0 ? 0.92 : 0.965;
    vec3 p = d * scale;
    vec3 id = floor(p);
    float h = hash13(id + float(layer) * 17.0);
    if (h < threshold) continue;
    vec3 star = id + 0.2 + 0.6 * vec3(hash13(id + 1.3), hash13(id + 7.1), hash13(id + 3.7));
    float dist = length(p - star);
    // Never sharper than a pixel, so stars do not shimmer as the camera drifts
    float sigma = max(0.04, uPixelAngle * scale * 0.7);
    float energy = min(1.0, 0.05 / sigma);
    float mag = pow((h - threshold) / (1.0 - threshold), 2.2);
    float twinkle = 0.82 + 0.18 * sin(uTime * (0.6 + h * 2.0) + h * 40.0);
    vec3 tint = mix(vec3(0.72, 0.8, 1.0), vec3(1.0, 0.86, 0.72), hash13(id + 5.9));
    col += tint * exp(-dist * dist / (sigma * sigma)) * (0.3 + 2.1 * mag) * twinkle * energy;
  }
  return col;
}

vec3 nebula(vec3 d) {
#if OCTAVES > 2
  float n = snoise(d * 2.2 + vec3(0.0, 0.0, uTime * 0.004)) * 0.6
          + snoise(d * 5.1 + vec3(3.1)) * 0.4;
  float m = smoothstep(-0.1, 0.9, n);
  return mix(vec3(0.05, 0.06, 0.16), vec3(0.16, 0.09, 0.26), m) * m * 0.22;
#else
  return vec3(0.0);
#endif
}

void main() {
  vec3 rd = normalize(vDir);
  vec3 ro = uCamPos;
  float camR = length(ro);
  float introGlow = smoothstep(0.0, 0.25, uIntro);

  // Analytic, anti-aliased shadow edge (one pixel ≈ uPixelAngle · distance in impact parameter)
  float bImpact = length(cross(ro, rd));
  float pw = uPixelAngle * camR;
  float shadow = dot(ro, rd) < 0.0
    ? 1.0 - smoothstep(B_CRIT - pw, B_CRIT + pw, bImpact)
    : 0.0;

  vec3 emit = vec3(0.0);
  vec3 haze = vec3(0.0);
  float alpha = 0.0;
  float minR = 1e4;
  vec3 minP = vec3(1.0, 0.0, 0.0);
  bool open = true;
  vec3 outDir;

  float bq = dot(ro, rd);
  float cq = dot(ro, ro) - uBound * uBound;
  float disc = bq * bq - cq;

  if (disc > 0.0 && -bq + sqrt(disc) > 0.0) {
    float tEnter = max(-bq - sqrt(disc), 0.0);
    vec3 p = ro + rd * tEnter;
    // Apply the deflection accumulated between the camera and the sphere entry
    vec3 v = bendToward(p, rd, weakDeflection(ro, rd) - weakDeflection(p, rd));
    vec3 L = cross(p, v);
    float h2 = dot(L, L);

    for (int i = 0; i < MAX_STEPS; i++) {
      float r = length(p);
      float dt = clamp(0.12 * r, 0.05, 2.2);

      // Velocity Verlet on the photon orbit equation a = -1.5 h² x / r⁵
      vec3 acc = -1.5 * h2 * p / pow(r, 5.0);
      vec3 pn = p + v * dt + 0.5 * acc * dt * dt;
      float rn = length(pn);
      vec3 accN = -1.5 * h2 * pn / pow(rn, 5.0);
      v += 0.5 * (acc + accN) * dt;

      // Every midplane crossing is sampled, so the far side lensed over the
      // shadow and higher-order images near the photon sphere all contribute
      if (p.y * pn.y < 0.0) {
        vec3 dir = normalize(v);
        vec3 hit = mix(p, pn, p.y / (p.y - pn.y));
        float rh = length(hit.xz);
        if (rh > uDiskInner && rh < uRingOuter) {
          // Move to the corrugated surface y = h along the ray (regularised 1/dir.y)
          float h = diskHeight(rh, atan(hit.z, hit.x));
          hit += dir * clamp(h * dir.y / (dir.y * dir.y + 1e-3), -1.2, 1.2);
          vec4 disk = sampleDisk(hit, dir);
          emit += (1.0 - alpha) * disk.rgb;
          alpha += (1.0 - alpha) * disk.a;
        }
      }

      // Faint warm haze hugging the disk
      float rxz = length(pn.xz);
      float thick = 0.22 + 0.07 * rxz;
      float hazeDensity = exp(-(pn.y * pn.y) / (thick * thick))
        * smoothstep(uDiskInner * 0.8, uDiskInner * 1.6, rxz)
        * pow(uDiskInner / max(rxz, uDiskInner), 1.6);
      vec3 hazeCol = temperatureColor(diskTemperature(max(rxz, uDiskInner * 1.2), uDiskInner));
      haze += (1.0 - alpha) * dt * hazeCol * hazeDensity * 0.04;

      p = pn;
      if (rn < minR) { minR = rn; minP = pn; }
      if (rn < R_HORIZON * 1.02) { open = false; break; }
      if (rn > uBound && dot(pn, v) > 0.0) break;
      if (alpha > 0.98) { open = false; break; }
    }

    // Out of steps while still orbiting close in: treat as captured
    if (length(p) < 2.0 * R_PHOTON) open = false;
    vec3 vd = normalize(v);
    outDir = bendToward(p, vd, weakDeflection(p, vd));
  } else {
    outDir = bendToward(ro, rd, weakDeflection(ro, rd));
  }

  // Photon ring: the resolved higher-order disk images come from the crossings
  // above; this thin residual stands in for the n ≥ 3 images that pile up
  // against the unstable photon orbit beyond the step budget.
  vec3 ring = vec3(0.0);
  if (open && minR < 2.0 * R_PHOTON) {
    float x = max(minR - R_PHOTON, 0.0);
    float glow = exp(-x * 30.0);
    vec3 tangent = normalize(vec3(-minP.z, 0.0, minP.x) + 1e-5);
    float side = dot(tangent, -rd) * uSpinDir;
    vec3 ringCol = temperatureColor(1.0 + 0.25 * side);
    ring = ringCol * glow * (1.0 + 0.4 * side) * (1.0 - alpha * 0.7) * PHOTON_RING_GAIN;
  }

  // Captured rays carry nothing but foreground disk light: the shadow stays black
  vec3 light = emit + (haze * (1.0 - shadow) + ring) * uGlow * introGlow;

  if (uThemeMode < 0.5) {
    if (open) {
      float pass = (1.0 - alpha) * (1.0 - shadow);
      light += (starField(outDir) + nebula(outDir)) * pass;
    }
    if (uHdr > 0.5) {
      // Bloom pipeline tone-maps, dithers and fades downstream. Alpha carries
      // only the horizon, so the composite can fade the disk without leaving
      // an opaque plate behind it.
      gl_FragColor = vec4(light, shadow);
    } else {
      vec3 tm = filmicTonemap(light * uExposure);
      tm = max(tm + (hash12(gl_FragCoord.xy) - 0.5) / 255.0, 0.0);
      // Fade the disk and glow, but keep the horizon opaque so it stays black
      tm *= uFade;
      float a = clamp(max(maxc(tm), shadow), 0.0, 1.0);
      gl_FragColor = vec4(min(tm, vec3(a)), a);
    }
  } else {
    // Light theme: the same light rendered as saturated ink on the pale page
    float peak = maxc(light);
    // Slightly stronger curve for richer colour and more contrast on paper
    float ink = pow(1.0 - exp(-peak * uExposure * 1.45), 1.1) * uFade;
    vec3 hue = light / max(peak, 1e-4);
    float whiteness = min(hue.r, min(hue.g, hue.b));
    // Keep more of the golden hue; the hottest cores print as deep amber ink
    vec3 inkCol = mix(hue * 0.82, vec3(0.6, 0.28, 0.06), smoothstep(0.65, 0.95, whiteness));
    inkCol += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
    // uShadowFade is 1 in the hero at every width, then eases down with scroll
    // so the solid disk does not sit behind dark text on the pale page
    float a = ink + (1.0 - ink) * shadow * uShadowFade;
    gl_FragColor = vec4(max(inkCol, 0.0) * ink, a);
  }
}
`;

/* ── Bloom pipeline: HDR threshold, dual-filter blur, filmic composite ──── */

/** Shared full-screen triangle/quad vertex pass for every post stage */
export const postVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Soft-knee bright pass + 5-tap dual-filter downsample (first bloom level) */
export const bloomPrefilterFragment = /* glsl */ `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 uTexel;
uniform float uExposure;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;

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
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 uTexel;
varying vec2 vUv;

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
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 uTexel;
varying vec2 vUv;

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

/** Final composite: HDR scene + bloom → filmic tone map, dither, fade, alpha */
export const bloomCompositeFragment = /* glsl */ `
precision highp float;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform float uExposure;
uniform float uStrength;
uniform float uFade;
varying vec2 vUv;

${GLSL_TONEMAP}

float maxc(vec3 c) { return max(c.r, max(c.g, c.b)); }

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec4 scene = texture2D(tScene, vUv);
  // No bloom inside the shadow; the disk crossing in front still carries its own light
  vec3 bloom = texture2D(tBloom, vUv).rgb * (1.0 - scene.a);
  vec3 hdr = scene.rgb * uExposure + bloom * uStrength;
  vec3 tm = filmicTonemap(hdr);
  tm = max(tm + (hash12(gl_FragCoord.xy) - 0.5) / 255.0, 0.0);
  tm *= uFade;
  // Keep the horizon opaque (scene.a carries the shadow coverage)
  float a = clamp(max(maxc(tm), scene.a), 0.0, 1.0);
  gl_FragColor = vec4(min(tm, vec3(a)), a);
}
`;

/* ── Dust: lensed, layered GPU particles ───────────────────────────────── */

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
  vec3 nP = P / dp;
  vec3 nH = H / dh;
  float cosT = clamp(dot(nP, nH), -1.0, 1.0);
  float theta = acos(cosT);
  float thetaE2 = 2.0 * max(dp - dh, 0.0) / (dp * dh);
  float thetaL = 0.5 * (theta + sqrt(theta * theta + 4.0 * thetaE2));
  vec3 perp = nP - nH * cosT;
  float pl = length(perp);
  perp = pl > 1e-5 ? perp / pl : normalize(cross(nH, vec3(0.0, 1.0, 0.0)));
  float shadowAngle = B_CRIT / dh;
  float behind = smoothstep(0.0, 1.0, dp - dh);
  hidden = behind * (1.0 - smoothstep(shadowAngle * 0.95, shadowAngle * 1.25, thetaL));
  return (nH * cos(thetaL) + perp * sin(thetaL)) * dp;
}

void main() {
  float halo = aLayer;

  // Disk dust slowly spirals inward and respawns; halo dust drifts on inclined orbits
  float life = fract(uTime * mix(0.012, 0.004, halo) + aPhase);
  float r = aRadius * mix(1.0, 0.72, life * (1.0 - halo));
  float omega = uOrbit * pow(max(r, 2.0), -1.5) * mix(1.0, 0.55, halo);
  float ang = aAngle + uSpinTime * omega;

  vec3 pos = orbitPosition(r, ang, aIncl, aNode);
  pos.y += sin(uTime * 0.5 + aPhase * 6.2831) * 0.004 * r * r * (1.0 - halo);

  // Cursor pushes nearby disk dust aside (disk plane, y = 0)
  if (uMouseInfluence > 0.0 && length(uMouse.xz) > 0.15) {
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
  float size = uSize * aScale * uPixelRatio * 58.0 / depth;
  size = min(size, 26.0 * uPixelRatio);

  // Fast inner dust leaves a short light trail along its orbit
  vStreakDir = vec2(1.0, 0.0);
  vStretch = 1.0;
  if (aTrail > 0.5) {
    vec3 prev = orbitPosition(r, ang - omega * 0.32 * uSpinDir, aIncl, aNode);
    float hiddenPrev;
    vec3 Pp = lensView((modelViewMatrix * vec4(prev, 1.0)).xyz, H, hiddenPrev);
    vec4 clipPrev = projectionMatrix * vec4(Pp, 1.0);
    vec2 delta = (clip.xy / clip.w - clipPrev.xy / clipPrev.w) * 0.5 * uResolution;
    float len = length(delta);
    if (len > 1e-3) {
      vStreakDir = delta / len;
      vStretch = clamp(len / max(size, 1.0), 1.0, 6.0);
    }
  }
  gl_PointSize = max(size * vStretch, 1.0);

  float rn = clamp((r - uDiskInner) / (uDiskOuter - uDiskInner), 0.0, 1.0);
  float lifeFade = mix(
    smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.8, 1.0, life)),
    0.75 + 0.25 * sin(uTime * 0.7 + aPhase * 40.0),
    halo
  );
  float plunge = mix(smoothstep(2.3, 3.4, r), 1.0, halo);
  float nearFade = smoothstep(3.0, 11.0, depth);
  float farFade = 1.0 - smoothstep(48.0, 75.0, depth);
  float reveal = mix(1.0 - smoothstep(uIntro * 1.3 - 0.25, uIntro * 1.3, rn), 1.0, halo);
  float introFade = smoothstep(0.05, 0.3, uIntro);

  // In HDR mode the bloom composite applies the fade; avoid fading twice here
  vAlpha = aBrightness * lifeFade * plunge * nearFade * farFade * reveal * introFade
         * (1.0 - hidden) * mix(1.0, 0.45, halo) * mix(uFade, 1.0, uHdr);

  // Disk dust takes the local disk temperature; the outer dust beyond the disk stays warm
  vec3 col = temperatureColor(diskTemperature(max(r, uDiskInner * 1.2), uDiskInner));
  col = mix(col, vec3(0.42, 0.56, 1.0), halo * 0.3);
  // Light theme: deep ink grains instead of glowing motes
  vColor = mix(col, col * 0.55, uThemeMode);
}
`;

export const dustFragment = /* glsl */ `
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

  // Trails taper from a bright head to a faint tail
  float taper = vStretch > 1.01 ? mix(0.25, 1.0, smoothstep(-0.5, 0.45, along)) : 1.0;

  if (uThemeMode > 0.5) {
    float grain = smoothstep(1.0, 0.45, d);
    gl_FragColor = vec4(vColor, grain * vAlpha * taper * 0.85);
  } else {
    float core = exp(-d * d * 9.0);
    float glow = exp(-d * d * 2.6) * 0.28;
    gl_FragColor = vec4(vColor, (core + glow) * vAlpha * taper);
  }
}
`;

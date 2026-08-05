/**
 * GLSL shaders for black hole event horizon, photon ring,
 * accretion disk particles, and gravitational lensing shell.
 */

/** Shared procedural noise (GLSL) */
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

/* ── Accretion disk particles ────────────────────────────────────────────── */

export const accretionVertex = /* glsl */ `
${GLSL_NOISE}

uniform float uTime;
uniform float uSpinTime;
uniform float uOrbitalSpeed;
uniform float uAnimationSpeed;
uniform float uTurbulence;
uniform float uNoiseScale;
uniform float uNoiseFrequency;
uniform float uInnerRadius;
uniform float uOuterRadius;
uniform float uParticleSize;
uniform float uGravStrength;
uniform float uGravDistortion;
uniform float uThemeMode;
uniform float uHorizonRadius;
uniform vec3 uMouse;
uniform float uMouseInfluence;
uniform vec3 uCameraPos;
uniform float uIntro;

attribute float aRadius;
attribute float aAngle;
attribute float aScale;
attribute float aBrightness;
attribute float aPhase;
attribute float aLifetime;
attribute vec3 aNoiseOffset;

varying vec3 vColor;
varying float vAlpha;
varying float vBrightness;
varying float vRadiusNorm;

void main() {
  float t = uTime * uAnimationSpeed;
  float spinT = uSpinTime;
  float intro = clamp(uIntro, 0.0, 1.0);

  // Outer arms bloom a beat later — coherent spiral curtain, not random sparkle
  float rNorm0 = clamp((aRadius - uInnerRadius) / max(uOuterRadius - uInnerRadius, 0.001), 0.0, 1.0);
  float armDelay = rNorm0 * 0.2 + aPhase * 0.06;
  float unfoldRaw = clamp((intro - armDelay) / max(0.55, 1e-3), 0.0, 1.0);
  float unfold = unfoldRaw * unfoldRaw * (3.0 - 2.0 * unfoldRaw);

  // Birth as a tight luminous ring near the ISCO, then expand outward
  float collapsedR = mix(uInnerRadius * 0.92, uInnerRadius * 1.04, aPhase * 0.35);
  float r = mix(collapsedR, aRadius, unfold);

  // Global reverse whip → forward settle (whole disk flips together — consistent & premium)
  float reverseEnergy = (1.0 - smoothstep(0.48, 0.82, intro)) * mix(2.9, 1.6, intro);
  float forwardEnergy = smoothstep(0.52, 0.95, intro);
  float spinMul = -reverseEnergy + forwardEnergy;

  float kepler = uOrbitalSpeed * pow(max(uInnerRadius * 0.85, max(r, uInnerRadius * 0.5)), -1.45);
  float orbitNoise = snoise(vec3(aPhase * 0.7, r * 0.08, t * 0.04)) * 0.06;
  float angle = aAngle + spinT * kepler * spinMul * (1.0 + orbitNoise);
  // Gentle logarithmic unwind as arms open
  angle -= (1.0 - unfold) * (0.9 + rNorm0 * 2.4);

  // Quiet turbulence during birth → full disk energy after settle
  float turbGate = mix(0.12, 1.0, smoothstep(0.45, 1.0, intro));
  float nFreq = uNoiseFrequency * uNoiseScale;
  vec3 nPos = vec3(cos(angle) * r * 0.12, aPhase, sin(angle) * r * 0.12) * nFreq + aNoiseOffset;
  float turb = snoise(nPos + vec3(0.0, t * 0.1, 0.0)) * uTurbulence * turbGate;
  float turb2 = snoise(nPos * 1.8 + vec3(t * 0.07)) * uTurbulence * 0.45 * turbGate;

  r += turb * 0.28 * (r / uOuterRadius);
  angle += turb2 * 0.1;

  // Thin disk — slight lift during ignition, then settle flat
  float thickness = mix(0.04, 0.38, pow(rNorm0, 0.7)) * mix(1.25, 1.0, unfold);
  float y = sin(t * 0.75 + aPhase * 6.2831) * thickness * 0.3 + turb * thickness * 0.2;

  vec3 pos = vec3(cos(angle) * r, y, sin(angle) * r);

  // ── Cinematic gravitational warp (Interstellar-style disk wrap) ──
  float lenXZ = length(pos.xz);
  float distH = max(lenXZ - uHorizonRadius, 0.0);
  float nearHole = exp(-distH * (1.1 / max(uGravDistortion, 0.2))) * uGravStrength;

  // View-relative side: warp "behind" the hole upward into an Einstein-ring arc
  vec3 toCam = normalize(uCameraPos);
  vec3 radial = normalize(pos + 1e-5);
  float behind = clamp(dot(radial, -toCam), 0.0, 1.0);
  float front = clamp(dot(radial, toCam), 0.0, 1.0);

  // Upper wrap (far side of disk lifts around the hole)
  pos.y += nearHole * mix(0.9, 2.8, behind) * (0.55 + 0.45 * sign(aPhase - 0.5));
  // Slight foreshortening pull toward photon sphere
  float pull = nearHole * 0.5;
  pos.xz = mix(pos.xz, normalize(pos.xz + 1e-5) * (uHorizonRadius * 1.08), pull * 0.45);
  lenXZ = length(pos.xz);
  // Front-side dip under the silhouette
  pos.y -= nearHole * front * 0.55;

  // ── Mouse deflection — local-space repulsion away from cursor ──
  float mouseValid = step(0.15, length(uMouse.xz));
  if (mouseValid > 0.5) {
    float distMouse = length(pos.xz - uMouse.xz);
    float interactionRadius = 5.5;
    if (distMouse < interactionRadius) {
      vec3 dir = normalize(vec3(pos.x - uMouse.x, 0.0, pos.z - uMouse.z) + vec3(1e-5));
      float falloff = 1.0 - (distMouse / interactionRadius);
      falloff = falloff * falloff;
      float centerFactor = smoothstep(uHorizonRadius * 1.1, uOuterRadius * 0.7, lenXZ);
      pos += dir * falloff * 4.0 * centerFactor * uMouseInfluence;
    }
  }

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float rNorm = clamp((r - uInnerRadius) / max(uOuterRadius - uInnerRadius, 0.001), 0.0, 1.0);
  vRadiusNorm = rNorm;
  vBrightness = aBrightness;

  // Soft Doppler — subtle approaching-side lift (was too strong)
  vec3 tangent = normalize(vec3(-pos.z, 0.0, pos.x));
  float approach = clamp(dot(tangent, toCam) * 0.5 + 0.5, 0.0, 1.0);
  float doppler = mix(0.88, 1.12, approach);

  float sizeBoost = mix(1.7, 0.5, pow(rNorm, 0.9));
  // Light mode: fine sand grains — much smaller than dark additive glow
  float themeSize = mix(1.0, 0.5, uThemeMode);
  float warpBoost = 1.0 + nearHole * 0.45;
  float introSize = 1.0 + 0.28 * (1.0 - unfold);
  gl_PointSize = (52.0 * aScale * uParticleSize * sizeBoost * themeSize * warpBoost * introSize) / max(-mvPosition.z, 0.5);
  // Cap light-mode points tightly so they stay sand-like, not globules
  float maxSize = mix(48.0, 8.0, uThemeMode);
  gl_PointSize = clamp(gl_PointSize, 0.9, maxSize);

  float life = fract(t / max(aLifetime, 0.1) + aPhase);
  float lifeFade = smoothstep(0.0, 0.1, life) * (1.0 - smoothstep(0.85, 1.0, life));

  // Soft ISCO glow — thinner, quieter inner rim
  float isco = 1.0 - smoothstep(0.0, 0.08, rNorm);
  float outerFloor = mix(0.22, 0.38, uThemeMode);
  float radialBright = mix(1.35, outerFloor, pow(rNorm, 0.9)) + isco * 0.35;
  float depthFade = clamp(22.0 / max(-mvPosition.z, 1.0), 0.28, 1.0);
  // Soft fade-in + mid-intro bloom peak, then settle to steady state
  float introFade = smoothstep(0.0, 0.16, intro);
  float introBloom = 1.0 + 0.32 * (4.0 * intro * (1.0 - intro));
  vAlpha = lifeFade * radialBright * depthFade * doppler * mix(1.0, 0.88, uThemeMode) * introFade * introBloom;

  // Dark: luminous warm → magenta → periwinkle (additive)
  // Light: ink amber → violet → slate (sharp sand on pale UI)
  vec3 whiteHot = mix(vec3(1.0, 0.94, 0.88), vec3(0.68, 0.38, 0.16), uThemeMode);
  vec3 amber = mix(vec3(1.0, 0.62, 0.28), vec3(0.74, 0.34, 0.12), uThemeMode);
  vec3 magenta = mix(vec3(0.75, 0.35, 0.85), vec3(0.44, 0.20, 0.68), uThemeMode);
  vec3 cool = mix(vec3(0.4, 0.55, 1.0), vec3(0.26, 0.34, 0.72), uThemeMode);
  vec3 col = mix(whiteHot, amber, smoothstep(0.0, 0.28, rNorm));
  col = mix(col, magenta, smoothstep(0.22, 0.55, rNorm));
  col = mix(col, cool, smoothstep(0.5, 1.0, rNorm));
  col *= doppler;
  col = mix(col, whiteHot, isco * 0.2);
  vColor = col;
}
`;

export const accretionFragment = /* glsl */ `
uniform float uThemeMode;
uniform float uGlowIntensity;

varying vec3 vColor;
varying float vAlpha;
varying float vBrightness;
varying float vRadiusNorm;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d = length(uv);
  // Point sprites are squares — skip empty corners before any shading
  if (d > 0.5) discard;

  if (uThemeMode > 0.5) {
    // Sharp sand grain — hard edge, no glow halo
    float grain = smoothstep(0.42, 0.22, d);
    float a = grain * vAlpha * vBrightness;
    gl_FragColor = vec4(vColor, a);
  } else {
    float core = pow(smoothstep(0.5, 0.0, d), 2.6);
    float glow = exp(-d * 4.2) * 0.6 * uGlowIntensity;
    float soft = exp(-d * 1.9) * 0.25;
    float shape = clamp(core + glow + soft, 0.0, 1.0);
    float alpha = shape * vAlpha * vBrightness;
    vec3 col = vColor * (0.4 + core * 1.35);
    gl_FragColor = vec4(col * alpha, alpha);
  }
}
`;

/* ── Event horizon ───────────────────────────────────────────────────────── */

export const horizonVertex = /* glsl */ `
varying vec3 vNormal;
varying vec3 vViewDir;
varying vec3 vWorldPos;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const horizonFragment = /* glsl */ `
uniform float uThemeMode;
uniform float uGlowIntensity;
uniform float uTime;
uniform float uAnimationSpeed;
uniform float uIntro;

varying vec3 vNormal;
varying vec3 vViewDir;
varying vec3 vWorldPos;

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vViewDir);
  float intro = clamp(uIntro, 0.0, 1.0);
  float introGlow = smoothstep(0.0, 0.18, intro) * (1.0 + 0.38 * (4.0 * intro * (1.0 - intro)));

  // View-space fresnel — bright Einstein-ring limb
  float ndotv = abs(dot(n, v));
  float fresnel = pow(1.0 - ndotv, 3.4);
  float limb = smoothstep(0.15, 0.85, fresnel);

  // Soft corona just outside the silhouette
  float corona = pow(fresnel, 1.6) * uGlowIntensity * introGlow;

  // Warm accretion backlight + cool lensing tint
  vec3 warm = vec3(1.0, 0.55, 0.25);
  vec3 cool = vec3(0.45, 0.55, 1.0);
  float angle = atan(vWorldPos.z, vWorldPos.x);
  float mixW = 0.5 + 0.5 * sin(angle * 2.0 + uTime * uAnimationSpeed * 0.4);
  vec3 rimCol = mix(warm, cool, mixW);

  // Thin hard bright ring at the silhouette edge (shared language)
  float ring = smoothstep(0.55, 0.92, fresnel) * (1.0 - smoothstep(0.92, 1.0, fresnel));

  // Shared orange ↔ purple accretion rim (same energy both themes)
  vec3 rim = rimCol * corona * 1.8;
  rim += vec3(1.0, 0.9, 0.75) * ring * 2.2 * uGlowIntensity * introGlow;
  rim += cool * pow(fresnel, 5.0) * 0.65 * introGlow;
  rim += warm * limb * 0.22 * introGlow;

  if (uThemeMode > 0.5) {
    // Light mode — pearl core + the same orange/purple photon-sphere shine as dark
    float shade = mix(0.9, 1.0, ndotv);
    vec3 core = vec3(0.985, 0.988, 1.0) * shade;
    // Subtle cool underpaint so the limb has depth against pale UI
    core = mix(core, vec3(0.92, 0.93, 0.98), limb * 0.22);

    // Rim sits on white — keep full cinematic strength so orange/purple read clearly
    vec3 col = core + rim;
    gl_FragColor = vec4(col, 1.0);
  } else {
    // Dark mode — pure black core, luminous photon-sphere rim
    vec3 col = rim;
    gl_FragColor = vec4(col, 1.0);
  }
}
`;

/* ── Photon ring (thin ISCO light ring, not a planetary ring) ────────────── */

export const photonRingVertex = /* glsl */ `
uniform float uTime;
uniform float uAnimationSpeed;

varying vec2 vUv;
varying float vAngle;

void main() {
  vUv = uv;
  vAngle = atan(position.z, position.x);
  vec3 pos = position;
  float pulse = sin(uTime * uAnimationSpeed * 2.5 + vAngle * 8.0) * 0.012;
  pos *= 1.0 + pulse;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

export const photonRingFragment = /* glsl */ `
uniform float uTime;
uniform float uThemeMode;
uniform float uGlowIntensity;
uniform float uAnimationSpeed;
uniform float uIntro;

varying vec2 vUv;
varying float vAngle;

void main() {
  float intro = clamp(uIntro, 0.0, 1.0);
  float introGlow = smoothstep(0.04, 0.22, intro) * (1.0 + 0.42 * (4.0 * intro * (1.0 - intro)));

  // Very thin bright band — photon sphere, not a thick Saturn ring
  float radial = abs(vUv.y - 0.5) * 2.0;
  float ring = exp(-radial * radial * 42.0);
  float shimmer = 0.8 + 0.2 * sin(uTime * uAnimationSpeed * 4.0 + vAngle * 10.0);

  // Doppler: one side hotter
  float side = 0.5 + 0.5 * cos(vAngle);
  vec3 hot = mix(vec3(1.0, 0.88, 0.65), vec3(0.95, 0.55, 0.22), uThemeMode);
  vec3 cool = mix(vec3(0.55, 0.7, 1.0), vec3(0.42, 0.38, 0.95), uThemeMode);
  vec3 col = mix(cool, hot, side);

  // Light mode: richer ring so it reads against the pearl core + pale UI
  float alpha = ring * shimmer * uGlowIntensity * mix(1.35, 1.55, uThemeMode) * introGlow;

  if (uThemeMode > 0.5) {
    // Normal blending — unpremultiplied color
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  } else {
    gl_FragColor = vec4(col * alpha, alpha);
  }
}
`;

/* ── Gravitational lensing / corona shell ────────────────────────────────── */

export const lensingVertex = /* glsl */ `
varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const lensingFragment = /* glsl */ `
uniform float uTime;
uniform float uHorizonRadius;
uniform float uGravDistortion;
uniform float uGravStrength;
uniform float uThemeMode;
uniform float uGlowIntensity;
uniform float uAnimationSpeed;
uniform float uIntro;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  float r = length(vWorldPos);
  float dist = r - uHorizonRadius;
  float intro = clamp(uIntro, 0.0, 1.0);
  float introGlow = smoothstep(0.0, 0.2, intro) * (1.0 + 0.35 * (4.0 * intro * (1.0 - intro)));

  float distort = exp(-dist * dist * (0.9 / max(uGravDistortion, 0.05))) * uGravStrength;
  float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.8);

  // Tight luminous band just outside the horizon (Einstein ring haze)
  float band = smoothstep(0.0, 0.25, dist) * (1.0 - smoothstep(0.3, 2.2, dist));
  float pulse = 0.88 + 0.12 * sin(uTime * uAnimationSpeed * 1.8 + atan(vWorldPos.z, vWorldPos.x) * 5.0);

  vec3 warm = mix(vec3(1.0, 0.5, 0.22), vec3(0.92, 0.48, 0.18), uThemeMode);
  vec3 cool = mix(vec3(0.4, 0.55, 1.0), vec3(0.45, 0.42, 0.92), uThemeMode);
  vec3 col = mix(warm, cool, fresnel);

  float alpha = distort * band * fresnel * pulse * 0.75 * uGlowIntensity * introGlow;
  // Light mode corona: slightly stronger so haze wraps the pearl sphere
  alpha *= mix(1.25, 1.35, uThemeMode);
  alpha *= smoothstep(2.6, 0.4, dist);
  alpha = clamp(alpha, 0.0, 1.0);

  if (uThemeMode > 0.5) {
    gl_FragColor = vec4(col, alpha);
  } else {
    gl_FragColor = vec4(col * alpha, alpha);
  }
}
`;

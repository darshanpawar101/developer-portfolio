"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FLOW_PERIODS, flowCrossfadeInto, type BlackHoleConfig, type QualityPreset } from "./config";
import { createFullscreenTriangle } from "./geometry";
import { coreVertex, coreFragment } from "./shaders";
import { disposeMaterial } from "./dispose";
import { useSceneUniforms } from "./timeContext";

const flowScratch: [number, number, number, number] = [0, 0.5, 0, 1];

function writeFlow(out: THREE.Vector4, spinTime: number, period: number) {
  flowCrossfadeInto(flowScratch, spinTime, period);
  out.set(flowScratch[0], flowScratch[1], flowScratch[2], flowScratch[3]);
}

/**
 * Full-screen ray-traced pass: event horizon shadow, lensed accretion disk,
 * photon ring, haze and lensed star field.
 */
export function BlackHoleCore({
  config,
  quality,
}: {
  config: BlackHoleConfig;
  quality: QualityPreset;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const shared = useSceneUniforms();
  const lastViewRef = useRef({ h: -1, dpr: -1, fov: -1 });
  const lastSpinRef = useRef(NaN);

  const geometry = useMemo(() => createFullscreenTriangle(), []);

  const defines = useMemo(
    () => ({ MAX_STEPS: quality.maxSteps, OCTAVES: quality.noiseOctaves }),
    [quality.maxSteps, quality.noiseOctaves]
  );

  const uniforms = useMemo(
    () => ({
      uTime: shared.uTime,
      uSpinTime: shared.uSpinTime,
      uIntro: shared.uIntro,
      uSpinDir: shared.uSpinDir,
      uFade: shared.uFade,
      uShadowFade: shared.uShadowFade,
      uHdr: shared.uHdr,
      // Live references — three re-reads them at upload time each frame
      uInvProj: { value: camera.projectionMatrixInverse },
      uCamWorld: { value: camera.matrixWorld },
      uCamPos: { value: camera.position },
      uThemeMode: { value: config.themeMode },
      uExposure: { value: config.exposure },
      uGlow: { value: config.glowIntensity },
      uOrbit: { value: config.orbitalSpeed },
      uDiskInner: { value: config.diskInnerRadius },
      uDiskOuter: { value: config.diskOuterRadius },
      uRingOuter: { value: config.ringOuterRadius },
      uBound: { value: config.boundRadius },
      uPixelAngle: { value: 0.001 },
      uFlow: { value: new THREE.Vector4(0, 0.5, 0, 1) },
      uStreamFlow: { value: new THREE.Vector4(0, 0.5, 0, 1) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [camera, shared]
  );

  useEffect(() => {
    uniforms.uThemeMode.value = config.themeMode;
    uniforms.uExposure.value = config.exposure;
    uniforms.uGlow.value = config.glowIntensity;
    uniforms.uOrbit.value = config.orbitalSpeed;
    uniforms.uDiskInner.value = config.diskInnerRadius;
    uniforms.uDiskOuter.value = config.diskOuterRadius;
    uniforms.uRingOuter.value = config.ringOuterRadius;
    uniforms.uBound.value = config.boundRadius;
    invalidate();
  }, [
    config.themeMode,
    config.exposure,
    config.glowIntensity,
    config.orbitalSpeed,
    config.diskInnerRadius,
    config.diskOuterRadius,
    config.ringOuterRadius,
    config.boundRadius,
    uniforms,
    invalidate,
  ]);

  useFrame((state) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const h = state.size.height;
    const dpr = state.viewport.dpr;
    const lv = lastViewRef.current;
    if (h !== lv.h || dpr !== lv.dpr || cam.fov !== lv.fov) {
      lv.h = h;
      lv.dpr = dpr;
      lv.fov = cam.fov;
      const heightPx = h * dpr;
      uniforms.uPixelAngle.value =
        (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / Math.max(heightPx, 1);
    }

    const spin = shared.uSpinTime.value;
    if (spin !== lastSpinRef.current) {
      lastSpinRef.current = spin;
      writeFlow(uniforms.uFlow.value, spin, FLOW_PERIODS.disk);
      writeFlow(uniforms.uStreamFlow.value, spin, FLOW_PERIODS.stream);
    }
  });

  // Dispose replaced materials cleanly if shader defines ever change
  useEffect(() => {
    const mat = matRef.current;
    return () => {
      if (mat) disposeMaterial(mat);
    };
  }, [defines.MAX_STEPS, defines.OCTAVES]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh ref={meshRef} geometry={geometry} frustumCulled={false} renderOrder={-1}>
      <shaderMaterial
        ref={matRef}
        key={`${defines.MAX_STEPS}-${defines.OCTAVES}`}
        vertexShader={coreVertex}
        fragmentShader={coreFragment}
        uniforms={uniforms}
        defines={defines}
        blending={THREE.NoBlending}
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

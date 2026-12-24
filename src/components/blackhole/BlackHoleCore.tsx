"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { BlackHoleConfig, QualityPreset } from "./config";
import { coreVertex, coreFragment } from "./shaders";
import { disposeObject3D } from "./dispose";
import { useSceneUniforms } from "./timeContext";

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
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const shared = useSceneUniforms();

  const defines = useMemo(
    () => ({ MAX_STEPS: quality.maxSteps, OCTAVES: quality.noiseOctaves }),
    [quality.maxSteps, quality.noiseOctaves]
  );

  const uniforms = useMemo(
    () => ({
      ...shared,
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
    const heightPx = state.size.height * state.viewport.dpr;
    uniforms.uPixelAngle.value =
      (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / Math.max(heightPx, 1);
  });

  useEffect(() => {
    const mesh = meshRef.current;
    return () => {
      if (mesh) disposeObject3D(mesh);
    };
  }, []);

  return (
    <mesh ref={meshRef} frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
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

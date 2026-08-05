"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { BlackHoleConfig } from "./config";
import { generateAccretionDisk } from "./geometry";
import { accretionVertex, accretionFragment } from "./shaders";
import { disposeObject3D } from "./dispose";
import { useMouseOnPlane } from "./useMouseOnPlane";
import { useBlackHoleTime, useBlackHoleIntro, useBlackHoleSpinTime } from "./timeContext";

/** GPU-driven logarithmic spiral accretion disk with mouse deflection */
export function AccretionDisk({ config }: { config: BlackHoleConfig }) {
  const pointsRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const { camera } = useThree();
  const mouse = useMouseOnPlane(pointsRef);
  const sharedTime = useBlackHoleTime();
  const sharedIntro = useBlackHoleIntro();
  const sharedSpinTime = useBlackHoleSpinTime();
  const localCamera = useMemo(() => new THREE.Vector3(), []);
  const invMatrix = useMemo(() => new THREE.Matrix4(), []);
  const lastMouse = useMemo(() => new THREE.Vector3(999, 999, 999), []);
  const cameraCached = useRef(false);

  const attributes = useMemo(
    () => generateAccretionDisk(config),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      config.particleCount,
      config.seed,
      config.spiralArmCount,
      config.windingFactor,
      config.radialExpansion,
      config.armSeparation,
      config.densityFalloff,
      config.diskInnerRadius,
      config.diskOuterRadius,
      config.turbulenceStrength,
      config.noiseScale,
      config.particleLifetime,
    ]
  );

  const uniforms = useMemo(
    () => ({
      uTime: sharedTime,
      uSpinTime: sharedSpinTime,
      uOrbitalSpeed: { value: config.orbitalSpeed },
      uAnimationSpeed: { value: config.animationSpeed },
      uTurbulence: { value: config.turbulenceStrength },
      uNoiseScale: { value: config.noiseScale },
      uNoiseFrequency: { value: config.noiseFrequency },
      uInnerRadius: { value: config.diskInnerRadius },
      uOuterRadius: { value: config.diskOuterRadius },
      uParticleSize: { value: config.particleSize },
      uGravStrength: { value: config.gravitationalStrength },
      uGravDistortion: { value: config.gravitationalDistortion },
      uThemeMode: { value: config.themeMode },
      uHorizonRadius: { value: config.eventHorizonRadius },
      uGlowIntensity: { value: config.glowIntensity },
      uMouse: { value: new THREE.Vector3() },
      uMouseInfluence: { value: config.mouseInfluence },
      uCameraPos: { value: new THREE.Vector3() },
      uIntro: sharedIntro,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    uniforms.uOrbitalSpeed.value = config.orbitalSpeed;
    uniforms.uAnimationSpeed.value = config.animationSpeed;
    uniforms.uTurbulence.value = config.turbulenceStrength;
    uniforms.uNoiseScale.value = config.noiseScale;
    uniforms.uNoiseFrequency.value = config.noiseFrequency;
    uniforms.uInnerRadius.value = config.diskInnerRadius;
    uniforms.uOuterRadius.value = config.diskOuterRadius;
    uniforms.uParticleSize.value = config.particleSize;
    uniforms.uGravStrength.value = config.gravitationalStrength;
    uniforms.uGravDistortion.value = config.gravitationalDistortion;
    uniforms.uThemeMode.value = config.themeMode;
    uniforms.uHorizonRadius.value = config.eventHorizonRadius;
    uniforms.uGlowIntensity.value = config.glowIntensity;
    uniforms.uMouseInfluence.value = config.mouseInfluence;
  }, [
    config.orbitalSpeed,
    config.animationSpeed,
    config.turbulenceStrength,
    config.noiseScale,
    config.noiseFrequency,
    config.diskInnerRadius,
    config.diskOuterRadius,
    config.particleSize,
    config.gravitationalStrength,
    config.gravitationalDistortion,
    config.themeMode,
    config.eventHorizonRadius,
    config.glowIntensity,
    config.mouseInfluence,
    uniforms,
  ]);

  useEffect(() => {
    if (!materialRef.current) return;
    // Blending change does not require program recompile
    materialRef.current.blending =
      config.themeMode > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending;
  }, [config.themeMode]);

  // Camera dollies during intro — keep local-space camera fresh until settle
  useFrame(() => {
    if (pointsRef.current && (!cameraCached.current || sharedIntro.value < 1)) {
      pointsRef.current.updateWorldMatrix(true, false);
      invMatrix.copy(pointsRef.current.matrixWorld).invert();
      localCamera.copy(camera.position).applyMatrix4(invMatrix);
      uniforms.uCameraPos.value.copy(localCamera);
      if (sharedIntro.value >= 1) cameraCached.current = true;
    }

    if (
      Math.abs(mouse.x - lastMouse.x) > 1e-4 ||
      Math.abs(mouse.y - lastMouse.y) > 1e-4 ||
      Math.abs(mouse.z - lastMouse.z) > 1e-4
    ) {
      uniforms.uMouse.value.copy(mouse);
      lastMouse.copy(mouse);
    }
  });

  useEffect(() => {
    const points = pointsRef.current;
    return () => {
      if (points) disposeObject3D(points);
    };
  }, []);

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[attributes.positions, 3]} />
        <bufferAttribute attach="attributes-aRadius" args={[attributes.aRadius, 1]} />
        <bufferAttribute attach="attributes-aAngle" args={[attributes.aAngle, 1]} />
        <bufferAttribute attach="attributes-aScale" args={[attributes.aScale, 1]} />
        <bufferAttribute attach="attributes-aBrightness" args={[attributes.aBrightness, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[attributes.aPhase, 1]} />
        <bufferAttribute attach="attributes-aLifetime" args={[attributes.aLifetime, 1]} />
        <bufferAttribute attach="attributes-aNoiseOffset" args={[attributes.aNoiseOffset, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={accretionVertex}
        fragmentShader={accretionFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}

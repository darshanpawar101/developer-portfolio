"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { BlackHoleConfig } from "./config";
import {
  horizonVertex,
  horizonFragment,
  photonRingVertex,
  photonRingFragment,
  lensingVertex,
  lensingFragment,
} from "./shaders";
import { disposeObject3D } from "./dispose";

/** Stationary event-horizon sphere — black core (dark) / pearl core (light) with luminous limb */
export function EventHorizon({ config }: { config: BlackHoleConfig }) {
  const groupRef = useRef<THREE.Group>(null);

  const uniforms = useMemo(
    () => ({
      uThemeMode: { value: config.themeMode },
      uGlowIntensity: { value: config.glowIntensity },
      uTime: { value: 0 },
      uAnimationSpeed: { value: config.animationSpeed },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    uniforms.uThemeMode.value = config.themeMode;
    uniforms.uGlowIntensity.value = config.glowIntensity;
    uniforms.uAnimationSpeed.value = config.animationSpeed;
  }, [config.themeMode, config.glowIntensity, config.animationSpeed, uniforms]);

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
  });

  useEffect(() => {
    const group = groupRef.current;
    return () => {
      if (group) disposeObject3D(group);
    };
  }, []);

  return (
    <group ref={groupRef}>
      <mesh>
        <sphereGeometry args={[config.eventHorizonRadius, 64, 64]} />
        <shaderMaterial
          vertexShader={horizonVertex}
          fragmentShader={horizonFragment}
          uniforms={uniforms}
          depthWrite
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Thin photon-sphere ring — aligns with the disk, not a thick planetary ring */
export function PhotonRing({ config }: { config: BlackHoleConfig }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uThemeMode: { value: config.themeMode },
      uGlowIntensity: { value: config.glowIntensity },
      uAnimationSpeed: { value: config.animationSpeed },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    uniforms.uThemeMode.value = config.themeMode;
    uniforms.uGlowIntensity.value = config.glowIntensity;
    uniforms.uAnimationSpeed.value = config.animationSpeed;
  }, [config.themeMode, config.glowIntensity, config.animationSpeed, uniforms]);

  useEffect(() => {
    if (!materialRef.current) return;
    materialRef.current.blending =
      config.themeMode > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending;
    materialRef.current.needsUpdate = true;
  }, [config.themeMode]);

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
  });

  useEffect(() => {
    const mesh = meshRef.current;
    return () => {
      if (mesh) disposeObject3D(mesh);
    };
  }, []);

  return (
    <mesh ref={meshRef} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[config.photonRingRadius, config.photonRingWidth, 16, 160]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={photonRingVertex}
        fragmentShader={photonRingFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Soft corona / Einstein-ring haze around the horizon */
export function LensingShell({ config }: { config: BlackHoleConfig }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHorizonRadius: { value: config.eventHorizonRadius },
      uGravDistortion: { value: config.gravitationalDistortion },
      uGravStrength: { value: config.gravitationalStrength },
      uThemeMode: { value: config.themeMode },
      uGlowIntensity: { value: config.glowIntensity },
      uAnimationSpeed: { value: config.animationSpeed },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    uniforms.uHorizonRadius.value = config.eventHorizonRadius;
    uniforms.uGravDistortion.value = config.gravitationalDistortion;
    uniforms.uGravStrength.value = config.gravitationalStrength;
    uniforms.uThemeMode.value = config.themeMode;
    uniforms.uGlowIntensity.value = config.glowIntensity;
    uniforms.uAnimationSpeed.value = config.animationSpeed;
  }, [config, uniforms]);

  useEffect(() => {
    if (!materialRef.current) return;
    materialRef.current.blending =
      config.themeMode > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending;
    materialRef.current.needsUpdate = true;
  }, [config.themeMode]);

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
  });

  useEffect(() => {
    const mesh = meshRef.current;
    return () => {
      if (mesh) disposeObject3D(mesh);
    };
  }, []);

  const shellRadius = config.eventHorizonRadius * 1.85;

  return (
    <mesh ref={meshRef} scale={[1.05, 0.72, 1.05]}>
      <sphereGeometry args={[shellRadius, 48, 48]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={lensingVertex}
        fragmentShader={lensingFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

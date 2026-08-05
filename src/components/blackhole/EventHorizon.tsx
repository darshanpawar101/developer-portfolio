"use client";

import { useEffect, useMemo, useRef } from "react";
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
import { useBlackHoleTime, useBlackHoleIntro } from "./timeContext";

/** Stationary event-horizon sphere — black core (dark) / pearl core (light) with luminous limb */
export function EventHorizon({ config }: { config: BlackHoleConfig }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const sharedTime = useBlackHoleTime();
  const sharedIntro = useBlackHoleIntro();

  const uniforms = useMemo(
    () => ({
      uThemeMode: { value: config.themeMode },
      uGlowIntensity: { value: config.glowIntensity },
      uTime: sharedTime,
      uAnimationSpeed: { value: config.animationSpeed },
      uIntro: sharedIntro,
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
    const mesh = meshRef.current;
    return () => {
      if (mesh) disposeObject3D(mesh);
    };
  }, []);

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[config.eventHorizonRadius, 64, 64]} />
      <shaderMaterial
        vertexShader={horizonVertex}
        fragmentShader={horizonFragment}
        uniforms={uniforms}
        depthWrite
        toneMapped={false}
      />
    </mesh>
  );
}

/** Thin photon-sphere ring — aligns with the disk, not a thick planetary ring */
export function PhotonRing({ config }: { config: BlackHoleConfig }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const sharedTime = useBlackHoleTime();
  const sharedIntro = useBlackHoleIntro();

  const uniforms = useMemo(
    () => ({
      uTime: sharedTime,
      uThemeMode: { value: config.themeMode },
      uGlowIntensity: { value: config.glowIntensity },
      uAnimationSpeed: { value: config.animationSpeed },
      uIntro: sharedIntro,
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
    // Blending change does not require program recompile
    materialRef.current.blending =
      config.themeMode > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending;
  }, [config.themeMode]);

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
  const sharedTime = useBlackHoleTime();
  const sharedIntro = useBlackHoleIntro();

  const uniforms = useMemo(
    () => ({
      uTime: sharedTime,
      uHorizonRadius: { value: config.eventHorizonRadius },
      uGravDistortion: { value: config.gravitationalDistortion },
      uGravStrength: { value: config.gravitationalStrength },
      uThemeMode: { value: config.themeMode },
      uGlowIntensity: { value: config.glowIntensity },
      uAnimationSpeed: { value: config.animationSpeed },
      uIntro: sharedIntro,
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
  }, [
    config.eventHorizonRadius,
    config.gravitationalDistortion,
    config.gravitationalStrength,
    config.themeMode,
    config.glowIntensity,
    config.animationSpeed,
    uniforms,
  ]);

  useEffect(() => {
    if (!materialRef.current) return;
    materialRef.current.blending =
      config.themeMode > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending;
  }, [config.themeMode]);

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

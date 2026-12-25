"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { BlackHoleConfig, QualityPreset } from "./config";
import { generateDust } from "./geometry";
import { dustVertex, dustFragment } from "./shaders";
import { disposeMaterial } from "./dispose";
import { useMouseOnPlane } from "./useMouseOnPlane";
import { useSceneUniforms } from "./timeContext";

/** Lensed, layered GPU dust: orbiting disk motes with light trails plus a drifting halo */
export function DustField({
  config,
  quality,
  reducedMotion,
  hdr,
  dustScaleRef,
}: {
  config: BlackHoleConfig;
  quality: QualityPreset;
  reducedMotion: boolean;
  /** HDR bloom pipeline is active (dark theme + float targets) */
  hdr: boolean;
  dustScaleRef: { current: number };
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const geoRef = useRef<THREE.BufferGeometry | null>(null);
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const lastViewRef = useRef({ w: -1, h: -1, dpr: -1 });
  const invalidate = useThree((s) => s.invalidate);
  const mouse = useMouseOnPlane();
  const shared = useSceneUniforms();

  const attributes = useMemo(
    () => generateDust(config, quality.diskDustCount, quality.haloDustCount),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      config.seed,
      config.diskInnerRadius,
      config.diskOuterRadius,
      config.ringOuterRadius,
      quality.diskDustCount,
      quality.haloDustCount,
    ]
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
      uThemeMode: { value: config.themeMode },
      uOrbit: { value: config.orbitalSpeed },
      uSize: { value: config.particleSize },
      uPixelRatio: { value: 1 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uDiskInner: { value: config.diskInnerRadius },
      uDiskOuter: { value: config.diskOuterRadius },
      uMouse: { value: new THREE.Vector3() },
      uMouseInfluence: { value: config.mouseInfluence },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shared]
  );

  useEffect(() => {
    uniforms.uThemeMode.value = config.themeMode;
    uniforms.uOrbit.value = config.orbitalSpeed;
    uniforms.uSize.value = config.particleSize;
    uniforms.uDiskInner.value = config.diskInnerRadius;
    uniforms.uDiskOuter.value = config.diskOuterRadius;
    uniforms.uMouseInfluence.value = reducedMotion ? 0 : config.mouseInfluence;
    invalidate();
  }, [
    config.themeMode,
    config.orbitalSpeed,
    config.particleSize,
    config.diskInnerRadius,
    config.diskOuterRadius,
    config.mouseInfluence,
    reducedMotion,
    uniforms,
    invalidate,
  ]);

  useFrame((state) => {
    const dpr = state.viewport.dpr;
    const w = state.size.width;
    const h = state.size.height;
    const lv = lastViewRef.current;
    if (w !== lv.w || h !== lv.h || dpr !== lv.dpr) {
      lv.w = w;
      lv.h = h;
      lv.dpr = dpr;
      uniforms.uPixelRatio.value = dpr;
      uniforms.uResolution.value.set(w * dpr, h * dpr);
    }
    if (!reducedMotion) uniforms.uMouse.value.copy(mouse);

    const geo = geoRef.current;
    if (geo) {
      const drawCount = Math.max(1, Math.floor(attributes.count * dustScaleRef.current));
      if (geo.drawRange.count !== drawCount) geo.setDrawRange(0, drawCount);
    }
  });

  const isLight = config.themeMode > 0.5;
  const dustBlendingKey = `${isLight ? "light" : hdr ? "hdr" : "add"}`;

  // Dispose replaced BufferGeometry or ShaderMaterial cleanly on key changes and unmount
  useEffect(() => {
    const geo = geoRef.current;
    return () => {
      geo?.dispose();
    };
  }, [attributes.count]);

  useEffect(() => {
    const mat = matRef.current;
    return () => {
      if (mat) disposeMaterial(mat);
    };
  }, [dustBlendingKey]);

  const dustBlending = isLight
    ? { blending: THREE.NormalBlending }
    : hdr
      ? {
          blending: THREE.CustomBlending,
          blendEquation: THREE.AddEquation,
          blendSrc: THREE.SrcAlphaFactor,
          blendDst: THREE.OneFactor,
          blendEquationAlpha: THREE.AddEquation,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneFactor,
        }
      : { blending: THREE.AdditiveBlending };

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry ref={geoRef} key={attributes.count}>
        <bufferAttribute attach="attributes-position" args={[attributes.positions, 3]} />
        <bufferAttribute attach="attributes-aRadius" args={[attributes.aRadius, 1]} />
        <bufferAttribute attach="attributes-aAngle" args={[attributes.aAngle, 1]} />
        <bufferAttribute attach="attributes-aIncl" args={[attributes.aIncl, 1]} />
        <bufferAttribute attach="attributes-aNode" args={[attributes.aNode, 1]} />
        <bufferAttribute attach="attributes-aScale" args={[attributes.aScale, 1]} />
        <bufferAttribute attach="attributes-aBrightness" args={[attributes.aBrightness, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[attributes.aPhase, 1]} />
        <bufferAttribute attach="attributes-aLayer" args={[attributes.aLayer, 1]} />
        <bufferAttribute attach="attributes-aTrail" args={[attributes.aTrail, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        key={dustBlendingKey}
        vertexShader={dustVertex}
        fragmentShader={dustFragment}
        uniforms={uniforms}
        // Light: ink grains on the pale page. Dark+HDR: add colour into the
        // float target without touching its coverage alpha. Dark fallback: add
        // glow straight onto the transparent canvas.
        {...dustBlending}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}

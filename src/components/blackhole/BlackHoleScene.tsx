"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  createAdaptiveQualityState,
  introSpinRate,
  resolveFraming,
  scrollFade,
  shadowFade,
  stepAdaptiveQuality,
  type BlackHoleConfig,
  type QualityPreset,
} from "./config";
import { BlackHoleCore } from "./BlackHoleCore";
import { DustField } from "./DustField";
import { BloomPipeline } from "./BloomPipeline";
import { SceneUniformsContext, createSceneUniforms } from "./timeContext";

/** Large frame gaps (tab resume, GC pauses) must not jump the animation */
const MAX_FRAME_DELTA = 1 / 20;
/** Fixed moment rendered when the user prefers reduced motion */
const STILL_TIME = 24;
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

/** Exponential smoothing factor that behaves the same at any frame rate */
function damp(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

type ScrollState = { pageProgress: number; heroProgress: number };

function readScroll(): ScrollState {
  const el = document.documentElement;
  const max = Math.max(el.scrollHeight - window.innerHeight, 1);
  return {
    pageProgress: Math.min(1, Math.max(0, window.scrollY / max)),
    heroProgress: window.scrollY / Math.max(window.innerHeight, 1),
  };
}

/**
 * Black hole scene: ray-traced core plus lensed dust.
 * Owns the single animation clock, the camera rig (intro dolly, pointer
 * parallax, responsive framing) and scroll-driven spin and dimming.
 */
export function BlackHoleScene({
  config,
  quality,
  reducedMotion,
  floatSupport,
  onDprStepDown,
}: {
  config: BlackHoleConfig;
  quality: QualityPreset;
  reducedMotion: boolean;
  /** GPU can render to half-float targets — enables the dark-theme HDR bloom */
  floatSupport: boolean;
  onDprStepDown: (dpr: number) => void;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const shared = useMemo(() => createSceneUniforms(), []);

  const introElapsed = useRef(0);
  const scrollSpin = useRef(1);
  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointer = useRef({ x: 0, y: 0 });
  const scroll = useRef<ScrollState>({ pageProgress: 0, heroProgress: 0 });
  const bloomScaleRef = useRef(quality.bloomScale);
  const dustScaleRef = useRef(1);
  const dprRef = useRef<number | null>(null);

  // Layout breakpoints follow the viewport. Throttled via rAF so window drags
  // never trigger bursts of render-target reallocations.
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === "undefined" ? size.width : window.innerWidth,
    height: typeof window === "undefined" ? size.height : window.innerHeight,
  }));
  useEffect(() => {
    let rafId = 0;
    const apply = () => {
      rafId = 0;
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewport((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };
    const onResize = () => {
      if (!rafId) rafId = window.requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);
  const framing = useMemo(
    () => resolveFraming(viewport.width, viewport.height),
    [viewport.width, viewport.height]
  );

  const skipIntro = reducedMotion || config.introDuration <= 0;

  const targetFade = (heroProgress: number) => scrollFade(framing.baseFade, heroProgress);
  const targetShadowFade = (heroProgress: number) => shadowFade(heroProgress);

  const placeCamera = (introRaw: number) => {
    const dolly = easeOutQuint(introRaw);
    const t = reducedMotion ? 0 : shared.uTime.value;
    // Ultra-subtle suspended-in-deep-space drift (incommensurate frequencies, zero on reduced motion)
    const driftAz =
      (Math.sin(t * 0.083) * 0.014 + Math.sin(t * 0.041 + 0.9) * 0.008) *
      (reducedMotion ? 0 : 1);
    const driftEl =
      (Math.sin(t * 0.067 + 1.3) * 0.009 + Math.cos(t * 0.037) * 0.005) *
      (reducedMotion ? 0 : 1);
    const driftRoll = Math.sin(t * 0.053 + 2.4) * 0.005 * (reducedMotion ? 0 : 1);
    const driftDist = 1 + Math.sin(t * 0.059 + 0.4) * 0.012 * (reducedMotion ? 0 : 1);

    const distance =
      config.cameraDistance *
      framing.distanceScale *
      driftDist *
      (1.38 + (1 - 1.38) * dolly);
    const strength = reducedMotion ? 0 : config.parallaxStrength;
    const elevation =
      config.cameraElevation * (1.6 + (1 - 1.6) * dolly) +
      pointer.current.y * 0.038 * strength +
      driftEl;
    const azimuth =
      config.cameraAzimuth + pointer.current.x * 0.075 * strength + driftAz;
    const roll = config.cameraRoll + pointer.current.x * 0.014 * strength + driftRoll;

    camera.position.set(
      distance * Math.cos(elevation) * Math.sin(azimuth),
      distance * Math.sin(elevation),
      distance * Math.cos(elevation) * Math.cos(azimuth)
    );
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(roll);

    // Truck the camera in its view plane to apply the responsive framing offset.
    // Positive offsetX moves the hole right; positive offsetY moves it up.
    const aspect = size.width / Math.max(size.height, 1);
    const halfH = Math.tan(THREE.MathUtils.degToRad(config.fieldOfView) / 2) * distance;
    const halfW = halfH * aspect;
    _right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(_right, -framing.offsetX * halfW);
    camera.position.addScaledVector(_up, -framing.offsetY * halfH);
  };

  useLayoutEffect(() => {
    camera.fov = config.fieldOfView;
    camera.aspect = size.width / Math.max(size.height, 1);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, config.fieldOfView, invalidate]);

  // Intro runs once per motion preference — resizing must not replay it
  useLayoutEffect(() => {
    introElapsed.current = 0;
    if (skipIntro) {
      shared.uIntro.value = 1;
      shared.uSpinDir.value = 1;
    } else {
      shared.uIntro.value = 0;
      shared.uSpinDir.value = introSpinRate(0);
    }
    if (reducedMotion) {
      shared.uTime.value = STILL_TIME;
      shared.uSpinTime.value = STILL_TIME;
      pointer.current = { x: 0, y: 0 };
      pointerTarget.current = { x: 0, y: 0 };
    }
    scroll.current = readScroll();
    shared.uFade.value = targetFade(scroll.current.heroProgress);
    shared.uShadowFade.value = targetShadowFade(scroll.current.heroProgress);
    placeCamera(skipIntro ? 1 : 0);
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skipIntro, reducedMotion, config.cameraDistance, config.cameraElevation]);

  // Resize updates framing and fade without restarting the intro
  useLayoutEffect(() => {
    scroll.current = readScroll();
    shared.uFade.value = targetFade(scroll.current.heroProgress);
    shared.uShadowFade.value = targetShadowFade(scroll.current.heroProgress);
    const introRaw = skipIntro || shared.uIntro.value >= 1 ? 1 : introElapsed.current / Math.max(config.introDuration, 1e-3);
    placeCamera(Math.min(1, introRaw));
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [framing, size.width, size.height]);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -((e.clientY / window.innerHeight) * 2 - 1);
      pointerTarget.current.x = x;
      pointerTarget.current.y = y;
      shared.pointerNdc.x = x;
      shared.pointerNdc.y = y;
    };
    const onScroll = () => {
      scroll.current = readScroll();
      // Static frame: redraw only so the below-hero dimming follows the scroll position
      if (reducedMotion) {
        shared.uFade.value = targetFade(scroll.current.heroProgress);
        shared.uShadowFade.value = targetShadowFade(scroll.current.heroProgress);
        invalidate();
      }
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, framing, invalidate, shared]);

  useFrame((_, delta) => {
    if (reducedMotion) {
      placeCamera(1);
      return;
    }

    const dt = Math.min(delta, MAX_FRAME_DELTA);
    shared.uTime.value += dt * config.animationSpeed;

    let introRaw = 1;
    if (!skipIntro && shared.uIntro.value < 1) {
      introElapsed.current += dt;
      introRaw = Math.min(1, introElapsed.current / config.introDuration);
      shared.uIntro.value = easeInOutCubic(introRaw);
    }

    // Scroll depth 0 → 1 speeds the orbit 1x → 2x
    const targetSpin = 1 + scroll.current.pageProgress;
    scrollSpin.current += (targetSpin - scrollSpin.current) * damp(6, dt);
    const spinRate = introSpinRate(shared.uIntro.value);
    shared.uSpinTime.value += dt * config.animationSpeed * scrollSpin.current * spinRate;
    shared.uSpinDir.value = spinRate;

    shared.uFade.value +=
      (targetFade(scroll.current.heroProgress) - shared.uFade.value) * damp(4, dt);
    shared.uShadowFade.value +=
      (targetShadowFade(scroll.current.heroProgress) - shared.uShadowFade.value) * damp(4, dt);

    const follow = damp(2.2, dt);
    pointer.current.x += (pointerTarget.current.x - pointer.current.x) * follow;
    pointer.current.y += (pointerTarget.current.y - pointer.current.y) * follow;
    placeCamera(introRaw);
  });

  return (
    <SceneUniformsContext.Provider value={shared}>
      <BlackHoleCore config={config} quality={quality} />
      <DustField
        config={config}
        quality={quality}
        reducedMotion={reducedMotion}
        hdr={floatSupport}
        dustScaleRef={dustScaleRef}
      />
      {floatSupport && (
        <BloomPipeline config={config} quality={quality} bloomScaleRef={bloomScaleRef} />
      )}
      <ShaderWarmup />
      {!reducedMotion && (
        <AdaptiveQualityController
          minDpr={quality.minPixelRatio}
          initialBloomScale={quality.bloomScale}
          minDustScale={quality.minDustScale}
          bloomScaleRef={bloomScaleRef}
          dustScaleRef={dustScaleRef}
          dprRef={dprRef}
          onDprChange={onDprStepDown}
        />
      )}
    </SceneUniformsContext.Provider>
  );
}

function ShaderWarmup() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      const compileAsync = gl.compileAsync?.bind(gl);
      if (compileAsync) {
        void compileAsync(scene, camera).catch(() => {
          if (!cancelled) gl.compile(scene, camera);
        });
      } else {
        gl.compile(scene, camera);
      }
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [gl, scene, camera]);

  return null;
}

/**
 * Lightweight frame-time controller with hysteresis and capped recovery.
 * Sheds bloom resolution first, then dust density, then DPR, and only
 * recovers gradually when sustained frame times drop well below 60 Hz.
 */
function AdaptiveQualityController({
  minDpr,
  initialBloomScale,
  minDustScale,
  bloomScaleRef,
  dustScaleRef,
  dprRef,
  onDprChange,
}: {
  minDpr: number;
  initialBloomScale: number;
  minDustScale: number;
  bloomScaleRef: { current: number };
  dustScaleRef: { current: number };
  dprRef: { current: number | null };
  onDprChange: (dpr: number) => void;
}) {
  const initialDprRef = useRef<number | null>(null);
  const stateRef = useRef<ReturnType<typeof createAdaptiveQualityState> | null>(null);
  const setDpr = useThree((s) => s.setDpr);

  useFrame((state, delta) => {
    if (initialDprRef.current === null || !stateRef.current) {
      initialDprRef.current = state.viewport.dpr;
      dprRef.current = state.viewport.dpr;
      stateRef.current = createAdaptiveQualityState(state.viewport.dpr, initialBloomScale, 1);
    }

    const next = stepAdaptiveQuality(stateRef.current, delta, {
      initialDpr: initialDprRef.current,
      minDpr,
      initialBloomScale,
      minBloomScale: 0.5,
      initialDustScale: 1,
      minDustScale,
    });
    if (!next) return;

    bloomScaleRef.current = next.bloomScale;
    dustScaleRef.current = next.dustScale;
    if (next.dpr !== state.viewport.dpr) {
      dprRef.current = next.dpr;
      setDpr(next.dpr);
      onDprChange(next.dpr);
    }
  });

  return null;
}

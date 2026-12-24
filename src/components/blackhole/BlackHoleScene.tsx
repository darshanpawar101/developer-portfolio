"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  resolveFraming,
  scrollFade,
  shadowFade,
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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Exponential smoothing factor that behaves the same at any frame rate */
function damp(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

/** Intro spin: a reverse whip that settles into forward Keplerian rotation */
function introSpinRate(intro: number): number {
  const reverse = (1 - smoothstep(0.48, 0.82, intro)) * (2.9 + (1.6 - 2.9) * intro);
  const forward = smoothstep(0.52, 0.95, intro);
  return forward - reverse;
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

  // Layout breakpoints follow the viewport. The canvas is often ~15px narrower
  // because of the scrollbar, which would otherwise drop 1024px screens into
  // the centred tablet framing and park the hole on the heading.
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === "undefined" ? size.width : window.innerWidth,
    height: typeof window === "undefined" ? size.height : window.innerHeight,
  }));
  useEffect(() => {
    const update = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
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
    const distance = config.cameraDistance * framing.distanceScale * (1.38 + (1 - 1.38) * dolly);
    const strength = reducedMotion ? 0 : config.parallaxStrength;
    const elevation =
      config.cameraElevation * (1.6 + (1 - 1.6) * dolly) + pointer.current.y * 0.035 * strength;
    const azimuth = config.cameraAzimuth + pointer.current.x * 0.07 * strength;
    const roll = config.cameraRoll + pointer.current.x * 0.012 * strength;

    camera.position.set(
      distance * Math.cos(elevation) * Math.sin(azimuth),
      distance * Math.sin(elevation),
      distance * Math.cos(elevation) * Math.cos(azimuth)
    );
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(roll);

    // Truck the camera in its view plane so the hole sits beside the hero copy.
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
      pointerTarget.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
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
    shared.uSpinDir.value = Math.max(-1, Math.min(1, spinRate));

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
      />
      {floatSupport && <BloomPipeline config={config} quality={quality} />}
      {!reducedMotion && (
        <AdaptiveResolution minDpr={quality.minPixelRatio} onStepDown={onDprStepDown} />
      )}
    </SceneUniformsContext.Provider>
  );
}

/**
 * Steps the render resolution down when frame time stays above ~22 ms.
 * Never steps back up, so quality does not oscillate. The host owns the dpr
 * value, because the Canvas re-applies its dpr prop on every re-render.
 */
function AdaptiveResolution({
  minDpr,
  onStepDown,
}: {
  minDpr: number;
  onStepDown: (dpr: number) => void;
}) {
  const stats = useRef({ frames: 0, time: 0, strikes: 0, warmup: 0 });

  useFrame((state, delta) => {
    // Ignore hitches from tab switches and shader compilation
    if (delta > 0.25) return;
    const s = stats.current;
    s.warmup += delta;
    // The first seconds include shader compile and the intro dolly
    if (s.warmup < 3) return;
    s.frames += 1;
    s.time += delta;
    if (s.frames < 90) return;

    const average = s.time / s.frames;
    s.frames = 0;
    s.time = 0;
    s.strikes = average > 1 / 45 ? s.strikes + 1 : 0;
    if (s.strikes < 2) return;

    s.strikes = 0;
    const current = state.viewport.dpr;
    const next = Math.max(minDpr, Math.round(current * 0.8 * 100) / 100);
    if (next < current) onStepDown(next);
  });

  return null;
}

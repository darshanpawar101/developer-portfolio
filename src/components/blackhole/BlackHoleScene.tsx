"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { BlackHoleConfig } from "./config";
import { EventHorizon, PhotonRing, LensingShell } from "./EventHorizon";
import { AccretionDisk } from "./AccretionDisk";
import {
  TimeContext,
  IntroContext,
  SpinTimeContext,
  type TimeUniform,
} from "./timeContext";

/** Cinematic ease — slow inhale, confident middle, soft settle */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Camera lags the disk slightly for depth parallax */
function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function readScrollProgress(): number {
  if (typeof document === "undefined") return 0;
  const el = document.documentElement;
  const max = Math.max(el.scrollHeight - window.innerHeight, 1);
  return Math.min(1, Math.max(0, window.scrollY / max));
}

/**
 * Full black-hole scene: stationary horizon, photon ring,
 * gravitational corona, and GPU accretion disk.
 * First load plays a spiral-birth intro (camera push + disk unfold).
 * Orbital spin scales 1x → 2x with scroll depth.
 */
export function BlackHoleScene({ config }: { config: BlackHoleConfig }) {
  const { camera } = useThree();
  const sharedTime = useMemo<TimeUniform>(() => ({ value: 0 }), []);
  const sharedIntro = useMemo<TimeUniform>(() => ({ value: 0 }), []);
  const sharedSpinTime = useMemo<TimeUniform>(() => ({ value: 0 }), []);
  const introElapsed = useRef(0);
  const scrollSpin = useRef(1);
  const [reduceMotion, setReduceMotion] = useState(false);

  const endCamera = useMemo(() => {
    const elev = config.cameraElevation;
    const xz = config.cameraDistance * 0.7071;
    return new THREE.Vector3(xz, elev, xz);
  }, [config.cameraDistance, config.cameraElevation]);

  const startCamera = useMemo(() => {
    // Subtle pull-back — premium dolly, not a dramatic jump cut
    const elev = config.cameraElevation * 1.28;
    const xz = config.cameraDistance * 0.7071 * 1.38;
    return new THREE.Vector3(xz, elev, xz);
  }, [config.cameraDistance, config.cameraElevation]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    if (reduceMotion || config.introDuration <= 0) {
      sharedIntro.value = 1;
      camera.position.copy(endCamera);
      camera.lookAt(0, 0, 0);
    } else {
      sharedIntro.value = 0;
      introElapsed.current = 0;
      camera.position.copy(startCamera);
      camera.lookAt(0, 0, 0);
    }
  }, [reduceMotion, config.introDuration, sharedIntro, camera, startCamera, endCamera]);

  useFrame((_, delta) => {
    sharedTime.value += delta;

    // Scroll 0→1 maps to spin 1x→2x; ease toward target so scrubbing stays smooth
    const targetSpin = 1 + readScrollProgress();
    scrollSpin.current += (targetSpin - scrollSpin.current) * Math.min(1, delta * 6);
    sharedSpinTime.value += delta * config.animationSpeed * scrollSpin.current;

    if (reduceMotion || config.introDuration <= 0) {
      sharedIntro.value = 1;
      return;
    }

    if (sharedIntro.value >= 1) return;

    introElapsed.current += delta;
    const raw = Math.min(1, introElapsed.current / config.introDuration);
    // Disk uses cubic; camera uses quint so framing settles a beat after the spiral
    sharedIntro.value = easeInOutCubic(raw);
    camera.position.lerpVectors(startCamera, endCamera, easeOutQuint(raw));
    camera.lookAt(0, 0, 0);
  });

  // Mild disk tilt — enough for silhouette warp, not a flat planetary ring view
  const diskTilt = useMemo(() => [-0.55, 0.2, 0.05] as [number, number, number], []);

  return (
    <TimeContext.Provider value={sharedTime}>
      <IntroContext.Provider value={sharedIntro}>
        <SpinTimeContext.Provider value={sharedSpinTime}>
          <group>
            <EventHorizon config={config} />
            <group rotation={diskTilt}>
              <PhotonRing config={config} />
              <LensingShell config={config} />
              <AccretionDisk config={config} />
            </group>
          </group>
        </SpinTimeContext.Provider>
      </IntroContext.Provider>
    </TimeContext.Provider>
  );
}

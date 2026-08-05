"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { useTheme } from "next-themes";
import {
  type BlackHoleConfigInput,
  resolveConfig,
  adaptiveParticleCount,
  adaptivePixelRatio,
  BlackHoleScene,
} from "@/components/blackhole";

export type ParticleBackgroundV2Props = {
  /** Override any black-hole configuration parameter */
  config?: BlackHoleConfigInput;
  /** Show page radial / grid / noise overlays (same baseline as V1) */
  showOverlays?: boolean;
};

/**
 * ParticleBackgroundV2 — cinematic black hole with warped accretion disk.
 * Same shell as ParticleBackground; closer framing + mouse-deflectable particles.
 */
export function ParticleBackgroundV2({
  config: configInput,
  showOverlays = true,
}: ParticleBackgroundV2Props) {
  const { theme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const isLight = mounted && theme === "light";
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onVisibility = () => setTabVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const config = useMemo(() => {
    const base = resolveConfig(configInput);
    const count = adaptiveParticleCount(
      configInput?.particleCount ?? base.particleCount
    );
    return {
      ...base,
      particleCount: count,
      themeMode: isLight ? 1 : 0,
    };
  }, [configInput, isLight]);

  const dpr = useMemo(
    () => adaptivePixelRatio(config.pixelRatioLimit),
    [config.pixelRatioLimit]
  );

  // Match ParticleBackground camera [10, 3, 10] proportions
  const cameraPosition = useMemo(() => {
    const elev = config.cameraElevation;
    const xz = config.cameraDistance * 0.7071;
    return [xz, elev, xz] as [number, number, number];
  }, [config.cameraDistance, config.cameraElevation]);

  return (
    <div
      className="fixed inset-0 z-[-1] pointer-events-none bg-background transition-colors duration-500"
      style={{ transform: "translateZ(0)" }}
    >
      {showOverlays && (
        <>
          <div className="absolute inset-0 bg-radial-page" />
          <div className="absolute inset-0 bg-grid-overlay pointer-events-none" />
          <div
            className="absolute inset-0 opacity-[0.03] mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
            }}
          />
        </>
      )}

      <Canvas
        camera={{
          position: cameraPosition,
          fov: config.fieldOfView,
          near: 0.1,
          far: 120,
        }}
        dpr={dpr}
        frameloop={tabVisible ? "always" : "never"}
        gl={{
          powerPreference: "high-performance",
          alpha: true,
          antialias: false,
          depth: true,
          stencil: false,
        }}
        resize={{ scroll: false }}
        onCreated={({ gl, camera }) => {
          gl.setClearColor(0x000000, 0);
          camera.lookAt(0, 0, 0);
        }}
      >
        <BlackHoleScene config={config} />
      </Canvas>
    </div>
  );
}

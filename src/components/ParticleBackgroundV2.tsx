"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { useTheme } from "next-themes";
import {
  type BlackHoleConfigInput,
  QUALITY_PRESETS,
  readDeviceProfile,
  resolveConfig,
  resolveQualityTier,
  BlackHoleScene,
} from "@/components/blackhole";
import { BlackHoleFallback } from "@/components/BlackHoleFallback";

export type ParticleBackgroundV2Props = {
  /** Override any black-hole configuration parameter */
  config?: BlackHoleConfigInput;
  /** Show page radial / grid / noise overlays (same baseline as V1) */
  showOverlays?: boolean;
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function probeWebGL(): { webgl2: boolean; floatTargets: boolean } {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return { webgl2: false, floatTargets: false };
    // Half-float targets are required for the dark-theme HDR bloom
    const floatTargets = !!(
      gl.getExtension("EXT_color_buffer_float") ||
      gl.getExtension("EXT_color_buffer_half_float")
    );
    // Release the probe context immediately; browsers cap live contexts
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { webgl2: true, floatTargets };
  } catch {
    // Some privacy modes throw instead of returning null
    return { webgl2: false, floatTargets: false };
  }
}

/**
 * ParticleBackgroundV2 — ray-traced black hole behind the whole page.
 * Falls back to a static CSS rendering when WebGL2 is unavailable or the context is lost.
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
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false
  );
  const isLight = mounted && theme === "light";

  // Rendered client-only (ssr: false), so window is available in these initialisers
  const [quality] = useState(() => QUALITY_PRESETS[resolveQualityTier(readDeviceProfile())]);
  const [{ webgl2, floatTargets: floatSupport }] = useState(probeWebGL);
  const [contextLost, setContextLost] = useState(false);
  const [dpr, setDpr] = useState(() =>
    Math.min(window.devicePixelRatio || 1, quality.pixelRatioLimit)
  );
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const onVisibility = () => setTabVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const config = useMemo(
    () => ({ ...resolveConfig(configInput), themeMode: isLight ? 1 : 0 }),
    [configInput, isLight]
  );

  const onDprStepDown = useCallback((next: number) => setDpr(next), []);

  const frameloop = !tabVisible ? "never" : reducedMotion ? "demand" : "always";
  const useFallback = !webgl2 || contextLost;

  return (
    <div
      aria-hidden="true"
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

      {useFallback ? (
        <BlackHoleFallback />
      ) : (
        <Canvas
          camera={{ position: [0, 0, config.cameraDistance], fov: config.fieldOfView, near: 0.1, far: 200 }}
          dpr={dpr}
          frameloop={frameloop}
          gl={{
            powerPreference: "high-performance",
            alpha: true,
            antialias: false,
            depth: false,
            stencil: false,
          }}
          resize={{ scroll: false }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            gl.domElement.addEventListener("webglcontextlost", () => setContextLost(true), {
              once: true,
            });
          }}
        >
          <BlackHoleScene
            config={config}
            quality={quality}
            reducedMotion={reducedMotion}
            floatSupport={floatSupport}
            onDprStepDown={onDprStepDown}
          />
        </Canvas>
      )}
    </div>
  );
}

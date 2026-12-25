"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { useTheme } from "next-themes";
import {
  type BlackHoleConfigInput,
  type QualityPreset,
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
const SOFTWARE_RENDERER_RE = /swiftshader|llvmpipe|software|warp/i;

const CANVAS_GL = {
  powerPreference: "high-performance",
  alpha: true,
  antialias: false,
  depth: false,
  stencil: false,
} as const;

const CANVAS_RESIZE = { scroll: false } as const;
const CONTAINER_STYLE = { transform: "translateZ(0)" } as const;
const NOISE_OVERLAY_STYLE = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
} as const;

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

type WebGLProbe = {
  webgl2: boolean;
  floatTargets: boolean;
  softwareRenderer: boolean;
};

function probeWebGL(): WebGLProbe {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return { webgl2: false, floatTargets: false, softwareRenderer: false };
    // Half-float targets are required for the dark-theme HDR bloom
    const floatTargets = !!(
      gl.getExtension("EXT_color_buffer_float") ||
      gl.getExtension("EXT_color_buffer_half_float")
    );
    let softwareRenderer = false;
    try {
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
      softwareRenderer = SOFTWARE_RENDERER_RE.test(renderer);
    } catch {
      // Blocked by privacy settings — fall back to hardware heuristic
    }
    // Release the probe context immediately; browsers cap live contexts
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { webgl2: true, floatTargets, softwareRenderer };
  } catch {
    // Some privacy modes throw instead of returning null
    return { webgl2: false, floatTargets: false, softwareRenderer: false };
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

  // Defer the throwaway WebGL probe until after first paint so the portfolio
  // chrome can render before the background scene starts compiling shaders.
  const [probe, setProbe] = useState<WebGLProbe | null>(null);
  const [quality, setQuality] = useState<QualityPreset | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [dpr, setDpr] = useState(1);
  const [tabVisible, setTabVisible] = useState(true);
  const cleanupContextRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      if (cancelled) return;
      const nextProbe = probeWebGL();
      const nextQuality =
        QUALITY_PRESETS[resolveQualityTier(readDeviceProfile(nextProbe.softwareRenderer))];
      const nextDpr = Math.min(window.devicePixelRatio || 1, nextQuality.pixelRatioLimit);
      setProbe(nextProbe);
      setQuality(nextQuality);
      setDpr(nextDpr);
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    return () => {
      cleanupContextRef.current?.();
      cleanupContextRef.current = null;
    };
  }, []);

  const config = useMemo(
    () => ({ ...resolveConfig(configInput), themeMode: isLight ? 1 : 0 }),
    [configInput, isLight]
  );

  const cameraProps = useMemo(
    () => ({
      position: [0, 0, config.cameraDistance] as [number, number, number],
      fov: config.fieldOfView,
      near: 0.1,
      far: 200,
    }),
    [config.cameraDistance, config.fieldOfView]
  );

  const onDprStepDown = useCallback((next: number) => setDpr(next), []);

  const frameloop = !tabVisible ? "never" : reducedMotion ? "demand" : "always";

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[-1] pointer-events-none bg-background transition-colors duration-500"
      style={CONTAINER_STYLE}
    >
      {showOverlays && (
        <>
          <div className="absolute inset-0 bg-radial-page" />
          <div className="absolute inset-0 bg-grid-overlay pointer-events-none" />
          <div
            className="absolute inset-0 opacity-[0.03] mix-blend-overlay"
            style={NOISE_OVERLAY_STYLE}
          />
        </>
      )}

      {!probe || !quality || !probe.webgl2 || contextLost ? (
        <BlackHoleFallback />
      ) : (
        <Canvas
          camera={cameraProps}
          dpr={dpr}
          frameloop={frameloop}
          gl={CANVAS_GL}
          resize={CANVAS_RESIZE}
          onCreated={({ gl }) => {
            cleanupContextRef.current?.();
            gl.setClearColor(0x000000, 0);
            const dom = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => setContextLost(false);
            dom.addEventListener("webglcontextlost", onLost);
            dom.addEventListener("webglcontextrestored", onRestored);
            cleanupContextRef.current = () => {
              dom.removeEventListener("webglcontextlost", onLost);
              dom.removeEventListener("webglcontextrestored", onRestored);
            };
          }}
        >
          <BlackHoleScene
            config={config}
            quality={quality}
            reducedMotion={reducedMotion}
            floatSupport={probe.floatTargets}
            onDprStepDown={onDprStepDown}
          />
        </Canvas>
      )}
    </div>
  );
}

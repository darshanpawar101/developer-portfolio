"use client";

import { createContext, useContext } from "react";

export type SharedUniform = { value: number };

/**
 * Per-frame values written once by BlackHoleScene and read directly by shaders,
 * so animation never goes through React state.
 */
export type SceneUniforms = {
  /** Wall-clock animation time (seconds) */
  uTime: SharedUniform;
  /** Integrated orbital time — rate follows intro reversal and scroll depth */
  uSpinTime: SharedUniform;
  /** 0 → 1 first-load intro progress (1 when reduced motion) */
  uIntro: SharedUniform;
  /** Forward orbital rate, 0…1: eases up during the intro (scales Doppler beaming) */
  uSpinDir: SharedUniform;
  /** Overall visibility — dims below the hero and behind mobile copy */
  uFade: SharedUniform;
  /** Light-theme horizon opacity — 1 in the hero, eases down with scroll */
  uShadowFade: SharedUniform;
  /** 1 when the HDR bloom pipeline owns tone-mapping/fade, 0 for direct render */
  uHdr: SharedUniform;
  /** Shared mouse NDC written once by the scene pointer listener */
  pointerNdc: { x: number; y: number };
};

export function createSceneUniforms(): SceneUniforms {
  return {
    uTime: { value: 0 },
    uSpinTime: { value: 0 },
    uIntro: { value: 0 },
    uSpinDir: { value: 1 },
    uFade: { value: 1 },
    uShadowFade: { value: 1 },
    uHdr: { value: 0 },
    pointerNdc: { x: 0, y: 0 },
  };
}

export const SceneUniformsContext = createContext<SceneUniforms>(createSceneUniforms());

export function useSceneUniforms() {
  return useContext(SceneUniformsContext);
}

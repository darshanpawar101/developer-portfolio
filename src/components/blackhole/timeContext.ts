"use client";

import { createContext, useContext } from "react";

/** Shared animation clock — one useFrame writer for the whole scene */
export type TimeUniform = { value: number };

export const TimeContext = createContext<TimeUniform>({ value: 0 });

/** 0 → 1 load intro (spiral birth). Snap to 1 for reduced motion. */
export const IntroContext = createContext<TimeUniform>({ value: 1 });

/**
 * Accumulated orbital time (scroll-aware rate).
 * Integrates so changing scroll speed never snaps particle angles.
 */
export const SpinTimeContext = createContext<TimeUniform>({ value: 0 });

export function useBlackHoleTime() {
  return useContext(TimeContext);
}

export function useBlackHoleIntro() {
  return useContext(IntroContext);
}

export function useBlackHoleSpinTime() {
  return useContext(SpinTimeContext);
}

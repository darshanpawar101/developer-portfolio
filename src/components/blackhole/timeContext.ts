"use client";

import { createContext, useContext } from "react";

/** Shared animation clock — one useFrame writer for the whole scene */
export type TimeUniform = { value: number };

export const TimeContext = createContext<TimeUniform>({ value: 0 });

export function useBlackHoleTime() {
  return useContext(TimeContext);
}

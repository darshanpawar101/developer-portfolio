"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

type FadeInProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
  /** Match prior card entrance (opacity + slight scale) */
  scale?: boolean;
  margin?: string;
};

/** Thin whileInView fade — keeps framer out of large Server Component trees */
export function FadeIn({
  children,
  className,
  delay = 0,
  y = 20,
  duration = 0.5,
  scale = false,
  margin,
}: FadeInProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={
        shouldReduceMotion
          ? false
          : scale
            ? { opacity: 0, scale: 0.95, y }
            : { opacity: 0, y }
      }
      whileInView={scale ? { opacity: 1, scale: 1, y: 0 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, ...(margin ? { margin } : {}) }}
      transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

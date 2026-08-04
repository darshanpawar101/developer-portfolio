"use client";

import dynamic from "next/dynamic";

export const ParticleBackground = dynamic(
  () => import("@/components/ParticleBackground").then((mod) => mod.ParticleBackground),
  { ssr: false }
);

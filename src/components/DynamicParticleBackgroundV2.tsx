"use client";

import dynamic from "next/dynamic";

export const ParticleBackgroundV2 = dynamic(
  () =>
    import("@/components/ParticleBackgroundV2").then((mod) => mod.ParticleBackgroundV2),
  { ssr: false }
);

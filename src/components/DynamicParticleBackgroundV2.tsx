"use client";

import dynamic from "next/dynamic";
import { BlackHoleFallback } from "@/components/BlackHoleFallback";

function BackgroundLoadingFallback() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[-1] pointer-events-none bg-background"
    >
      <BlackHoleFallback />
    </div>
  );
}

export const ParticleBackgroundV2 = dynamic(
  () =>
    import("@/components/ParticleBackgroundV2").then((mod) => mod.ParticleBackgroundV2),
  { ssr: false, loading: BackgroundLoadingFallback }
);

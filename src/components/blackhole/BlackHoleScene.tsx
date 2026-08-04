"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import type { BlackHoleConfig } from "./config";
import { EventHorizon, PhotonRing, LensingShell } from "./EventHorizon";
import { AccretionDisk } from "./AccretionDisk";

/**
 * Full black-hole scene: stationary horizon, photon ring,
 * gravitational corona, and GPU accretion disk.
 * Camera framing mirrors ParticleBackground (~[10, 3, 10]).
 */
export function BlackHoleScene({ config }: { config: BlackHoleConfig }) {
  const { camera } = useThree();

  // Same isometric framing language as the galaxy spinner
  const cameraPos = useMemo(() => {
    const elev = config.cameraElevation;
    const xz = config.cameraDistance * 0.7071; // ≈ equal X/Z like [10,3,10]
    return [xz, elev, xz] as const;
  }, [config.cameraDistance, config.cameraElevation]);

  useEffect(() => {
    camera.position.set(cameraPos[0], cameraPos[1], cameraPos[2]);
    camera.lookAt(0, 0, 0);
  }, [camera, cameraPos]);

  // Mild disk tilt — enough for silhouette warp, not a flat planetary ring view
  const diskTilt = useMemo(() => [-0.55, 0.2, 0.05] as [number, number, number], []);

  return (
    <group>
      <EventHorizon config={config} />
      <group rotation={diskTilt}>
        <PhotonRing config={config} />
        <LensingShell config={config} />
        <AccretionDisk config={config} />
      </group>
    </group>
  );
}

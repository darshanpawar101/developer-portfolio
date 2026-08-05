"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { BlackHoleConfig } from "./config";
import { EventHorizon, PhotonRing, LensingShell } from "./EventHorizon";
import { AccretionDisk } from "./AccretionDisk";
import { TimeContext, type TimeUniform } from "./timeContext";

/**
 * Full black-hole scene: stationary horizon, photon ring,
 * gravitational corona, and GPU accretion disk.
 */
export function BlackHoleScene({ config }: { config: BlackHoleConfig }) {
  const { camera } = useThree();
  const sharedTime = useMemo<TimeUniform>(() => ({ value: 0 }), []);

  useFrame((_, delta) => {
    sharedTime.value += delta;
  });

  // Mild disk tilt — enough for silhouette warp, not a flat planetary ring view
  const diskTilt = useMemo(() => [-0.55, 0.2, 0.05] as [number, number, number], []);

  useEffect(() => {
    camera.lookAt(0, 0, 0);
  }, [camera]);

  return (
    <TimeContext.Provider value={sharedTime}>
      <group>
        <EventHorizon config={config} />
        <group rotation={diskTilt}>
          <PhotonRing config={config} />
          <LensingShell config={config} />
          <AccretionDisk config={config} />
        </group>
      </group>
    </TimeContext.Provider>
  );
}

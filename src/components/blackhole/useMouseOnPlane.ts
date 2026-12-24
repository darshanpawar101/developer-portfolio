/**
 * Shared mouse → disk-plane tracking.
 * Raycasts onto the target object's local XZ midplane (world-transformed),
 * then returns the hit in that object's local space — so shader deflection
 * matches cursor position even when the disk is tilted.
 */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export function useMouseOnPlane(targetRef?: RefObject<THREE.Object3D | null>) {
  const { camera } = useThree();
  const mouseNdc = useMemo(() => new THREE.Vector2(), []);
  const lastNdc = useMemo(() => new THREE.Vector2(999, 999), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const localHit = useMemo(() => new THREE.Vector3(), []);
  const current = useMemo(() => new THREE.Vector3(), []);
  const worldNormal = useMemo(() => new THREE.Vector3(), []);
  const worldPoint = useMemo(() => new THREE.Vector3(), []);
  const invMatrix = useMemo(() => new THREE.Matrix4(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);
  const dirty = useRef(false);
  const settling = useRef(0);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseNdc.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1
      );
      dirty.current = true;
      settling.current = 12; // keep lerping a few frames after move
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [mouseNdc]);

  useFrame(() => {
    if (Math.abs(mouseNdc.x) <= 0.001 && Math.abs(mouseNdc.y) <= 0.001) return;

    const ndcMoved =
      Math.abs(mouseNdc.x - lastNdc.x) > 1e-5 || Math.abs(mouseNdc.y - lastNdc.y) > 1e-5;

    if (!ndcMoved && settling.current <= 0) return;
    if (ndcMoved) {
      lastNdc.copy(mouseNdc);
      settling.current = 12;
    } else {
      settling.current -= 1;
    }
    dirty.current = false;

    const target = targetRef?.current;
    if (target) {
      target.updateWorldMatrix(true, false);
      target.getWorldQuaternion(quat);
      target.getWorldPosition(worldPoint);
      worldNormal.set(0, 1, 0).applyQuaternion(quat).normalize();
      plane.setFromNormalAndCoplanarPoint(worldNormal, worldPoint);

      raycaster.setFromCamera(mouseNdc, camera);
      if (raycaster.ray.intersectPlane(plane, hit)) {
        invMatrix.copy(target.matrixWorld).invert();
        localHit.copy(hit).applyMatrix4(invMatrix);
        current.lerp(localHit, 0.08);
      }
    } else {
      // Dust lives in world space, so the disk plane stays the world XZ plane
      raycaster.setFromCamera(mouseNdc, camera);
      if (raycaster.ray.intersectPlane(plane, hit)) {
        current.lerp(hit, 0.08);
      }
    }
  });

  return current;
}

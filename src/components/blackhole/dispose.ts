/**
 * Resource disposal helpers for Three.js objects.
 */

import type * as THREE from "three";

export function disposeMaterial(material: THREE.Material | THREE.Material[]) {
  const list = Array.isArray(material) ? material : [material];
  for (const m of list) {
    m.dispose();
  }
}

export function disposeObject3D(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh | THREE.Points | THREE.Line;
    if ("geometry" in mesh && mesh.geometry) {
      mesh.geometry.dispose();
    }
    if ("material" in mesh && mesh.material) {
      disposeMaterial(mesh.material as THREE.Material | THREE.Material[]);
    }
  });
}

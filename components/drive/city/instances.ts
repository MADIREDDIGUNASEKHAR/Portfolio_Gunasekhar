import * as THREE from "three";

export interface InstanceItem {
  x: number;
  y?: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rot?: number;
  color?: string;
}

/** Writes per-instance transforms and colours once the instanced mesh exists. */
export function fillInstances(mesh: THREE.InstancedMesh | null, items: InstanceItem[]) {
  if (!mesh) return;
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  items.forEach((it, i) => {
    o.position.set(it.x, it.y ?? 0, it.z);
    o.rotation.set(0, it.rot ?? 0, 0);
    o.scale.set(it.sx, it.sy, it.sz);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (it.color) mesh.setColorAt(i, c.set(it.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

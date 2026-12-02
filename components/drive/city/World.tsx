"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "@/lib/utils";
import { curve, curveLength, nearPlaza, plazas, ROAD_HALF, roadDist2, sideAt, stopU, WALK_OUTER } from "../route";
import type { Palette } from "./palette";

/* ───────────── Helpers ───────────── */

/** A flat strip following the road between two sideways offsets (negative = other side). */
function ribbon(inner: number, outer: number, y: number, segments = 500) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = curve.getPointAt(u);
    const s = sideAt(u);
    pos.push(p.x + s.x * inner, y, p.z + s.z * inner, p.x + s.x * outer, y, p.z + s.z * outer);
    if (i < segments) {
      const a = i * 2;
      // Wind so the face points up whichever side of the road the strip is on.
      if (outer > inner) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Writes per-instance transforms and colours once the instanced mesh exists. */
function fillInstances(
  mesh: THREE.InstancedMesh | null,
  items: { x: number; y?: number; z: number; sx: number; sy: number; sz: number; rot?: number; color?: string }[],
) {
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

/* ───────────── Road ───────────── */

function Road({ p }: { p: Palette }) {
  const g = useMemo(
    () => ({
      asphalt: ribbon(-ROAD_HALF, ROAD_HALF, 0.02),
      edgeL: ribbon(ROAD_HALF - 0.35, ROAD_HALF - 0.2, 0.03),
      edgeR: ribbon(-(ROAD_HALF - 0.35), -(ROAD_HALF - 0.2), 0.03),
      walkL: ribbon(ROAD_HALF, WALK_OUTER, 0.08),
      walkR: ribbon(-ROAD_HALF, -WALK_OUTER, 0.08),
    }),
    [],
  );

  const dashes = useMemo(() => {
    const n = Math.floor(curveLength / 4);
    return Array.from({ length: n }, (_, i) => {
      const u = (i + 0.5) / n;
      const pt = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      return { x: pt.x, y: 0.03, z: pt.z, sx: 1, sy: 1, sz: 1, rot: Math.atan2(t.x, t.z) };
    });
  }, []);

  // Painted chevrons on the approach to every stop
  const chevrons = useMemo(() => {
    const out: { x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number }[] = [];
    for (const su of stopU.slice(1)) {
      for (const back of [5, 7.5, 10]) {
        const u = su - back / curveLength;
        const pt = curve.getPointAt(u);
        const t = curve.getTangentAt(u);
        out.push({ x: pt.x, y: 0.035, z: pt.z, sx: 1.3, sy: 1, sz: 1.3, rot: Math.atan2(t.x, t.z) });
      }
    }
    return out;
  }, []);
  const chevron = useMemo(() => {
    const shape = new THREE.Shape([
      new THREE.Vector2(-1, -0.2),
      new THREE.Vector2(0, 0.6),
      new THREE.Vector2(1, -0.2),
      new THREE.Vector2(1, 0.25),
      new THREE.Vector2(0, 1.05),
      new THREE.Vector2(-1, 0.25),
    ]);
    return new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2); // lay flat, pointing along +Z
  }, []);

  return (
    <group>
      <instancedMesh ref={(m) => fillInstances(m, chevrons)} args={[chevron, undefined, chevrons.length]}>
        <meshBasicMaterial color={p.night ? "#d9b84e" : "#ffd65a"} side={THREE.DoubleSide} />
      </instancedMesh>
      <mesh geometry={g.asphalt} receiveShadow>
        <meshStandardMaterial color={p.road} />
      </mesh>
      {[g.edgeL, g.edgeR].map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshBasicMaterial color={p.line} />
        </mesh>
      ))}
      {[g.walkL, g.walkR].map((geo, i) => (
        <mesh key={i} geometry={geo} receiveShadow>
          <meshStandardMaterial color={p.sidewalk} />
        </mesh>
      ))}
      <instancedMesh ref={(m) => fillInstances(m, dashes)} args={[undefined, undefined, dashes.length]}>
        <boxGeometry args={[0.16, 0.01, 1.8]} />
        <meshBasicMaterial color={p.line} />
      </instancedMesh>
    </group>
  );
}

/* ───────────── Buildings ───────────── */

const FLOOR = 1.15;
const BUILDING_FLOORS = [3, 5, 7, 10, 14];

/** A 4×4 tile of window bays. Day: wall + glass. Night: the emissive copy lights a random subset. */
function windowTextures(p: Palette) {
  const make = (lit: boolean) => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = lit ? "#000000" : "#ffffff";
    ctx.fillRect(0, 0, size, size);
    const rand = mulberry32(5);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const on = rand() < 0.5;
        ctx.fillStyle = lit ? (on ? p.windowLit : "#000000") : p.window;
        ctx.fillRect(col * 32 + 7, row * 32 + 8, 18, 17);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  };
  return { map: make(false), emissive: p.night ? make(true) : null };
}

function buildingGeometry(floors: number) {
  const g = new THREE.BoxGeometry(1, floors * FLOOR, 1).translate(0, (floors * FLOOR) / 2, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.75, uv.getY(i) * (floors / 4));
  return g;
}

interface Lot {
  x: number;
  z: number;
  sx: number;
  sz: number;
  rot: number;
  /** 0..1, picks a wall colour from the current palette. */
  shade: number;
  type: number;
}

function planBuildings(): Lot[] {
  const rand = mulberry32(21);
  const lots: Lot[] = [];
  const free = (x: number, z: number, r: number) => lots.every((l) => (l.x - x) ** 2 + (l.z - z) ** 2 > r * r);
  const add = (x: number, z: number, rot: number, near: boolean) => {
    const sx = 4 + rand() * 2.5;
    const sz = 4 + rand() * 2.5;
    const reach = Math.max(sx, sz) / 2;
    if (roadDist2(x, z) < (WALK_OUTER + 3 + reach) ** 2) return;
    if (nearPlaza(x, z, 1 + reach) || !free(x, z, 5.8)) return;
    // Lower buildings along the street, taller ones behind for a skyline.
    const type = near ? Math.floor(rand() * 4) : 2 + Math.floor(rand() * 3);
    lots.push({ x, z, sx, sz, rot, shade: rand(), type });
  };

  // Street frontage on both sides
  const step = 6.5 / curveLength;
  for (let u = 0; u <= 1; u += step) {
    const pt = curve.getPointAt(u);
    const s = sideAt(u);
    const t = curve.getTangentAt(u);
    for (const side of [1, -1]) {
      const off = side * (10.5 + rand() * 1.5);
      add(pt.x + s.x * off, pt.z + s.z * off, Math.atan2(t.x, t.z), true);
    }
  }
  // Back blocks
  for (let x = -60; x <= 100; x += 9) {
    for (let z = -230; z <= 40; z += 9) {
      add(x + (rand() - 0.5) * 3, z + (rand() - 0.5) * 3, Math.floor(rand() * 4) * (Math.PI / 2), false);
    }
  }
  return lots;
}

/** Layouts are fixed (seeded), so they're planned once and shared with the free-drive collision. */
const LOTS = planBuildings();
const pick = (list: string[], shade: number) => list[Math.floor(shade * list.length)];

function Buildings({ p }: { p: Palette }) {
  const lots = LOTS;
  const textures = useMemo(() => windowTextures(p), [p]);
  const parts = useMemo(() => {
    const wall = new THREE.MeshStandardMaterial({
      map: textures.map,
      emissiveMap: textures.emissive,
      emissive: p.night ? "#ffffff" : "#000000",
      emissiveIntensity: p.night ? 1 : 0,
      roughness: 0.9,
    });
    const roof = new THREE.MeshStandardMaterial({ color: p.roof, roughness: 1 });
    // BoxGeometry face order: +x, -x, +y (roof), -y, +z, -z
    return { materials: [wall, wall, roof, roof, wall, wall], geometries: BUILDING_FLOORS.map(buildingGeometry) };
  }, [p, textures]);

  return (
    <>
      {BUILDING_FLOORS.map((_, type) => {
        const mine = lots.filter((l) => l.type === type);
        if (!mine.length) return null;
        return (
          <instancedMesh
            key={`${type}-${p.night}`}
            ref={(m) => fillInstances(m, mine.map((l) => ({ ...l, sy: 1, color: pick(p.walls, l.shade) })))}
            args={[parts.geometries[type], parts.materials, mine.length]}
            castShadow
            receiveShadow
          />
        );
      })}
    </>
  );
}

/* ───────────── Trees, lamps, clouds ───────────── */

function planTrees() {
  const rand = mulberry32(8);
  const out: { x: number; z: number; s: number; shade: number }[] = [];
  const step = 9 / curveLength;
  for (let u = 0.01; u <= 1; u += step) {
    const pt = curve.getPointAt(u);
    const s = sideAt(u);
    for (const side of [1, -1]) {
      const off = side * (WALK_OUTER + 1.6);
      const x = pt.x + s.x * off;
      const z = pt.z + s.z * off;
      if (roadDist2(x, z) < (WALK_OUTER + 1) ** 2 || nearPlaza(x, z)) continue;
      out.push({ x, z, s: 0.8 + rand() * 0.5, shade: rand() });
    }
  }
  return out;
}

const TREES = planTrees();

function Trees({ p }: { p: Palette }) {
  const trees = TREES;

  return (
    <>
      <instancedMesh
        ref={(m) => fillInstances(m, trees.map((t) => ({ x: t.x, y: 0.7 * t.s, z: t.z, sx: t.s, sy: t.s, sz: t.s })))}
        args={[undefined, undefined, trees.length]}
        castShadow
      >
        <cylinderGeometry args={[0.12, 0.16, 1.4, 6]} />
        <meshStandardMaterial color={p.trunk} flatShading />
      </instancedMesh>
      <instancedMesh
        key={`leaves-${p.night}`}
        ref={(m) => fillInstances(m, trees.map((t) => ({ x: t.x, y: 1.4 * t.s + 0.6 * t.s, z: t.z, sx: t.s, sy: t.s * 1.15, sz: t.s, color: pick(p.leaves, t.shade) })))}
        args={[undefined, undefined, trees.length]}
        castShadow
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial flatShading />
      </instancedMesh>
    </>
  );
}

function Lamps({ p }: { p: Palette }) {
  const lamps = useMemo(() => {
    const out: { x: number; z: number; hx: number; hz: number; rot: number }[] = [];
    const n = Math.floor(curveLength / 13);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.25) / n;
      const side = i % 2 ? 1 : -1;
      const pt = curve.getPointAt(u);
      const s = sideAt(u);
      const x = pt.x + s.x * side * (ROAD_HALF + 0.6);
      const z = pt.z + s.z * side * (ROAD_HALF + 0.6);
      if (nearPlaza(x, z)) continue;
      // The head hangs 0.4 out over the road
      out.push({ x, z, hx: x - s.x * side * 0.4, hz: z - s.z * side * 0.4, rot: Math.atan2(s.x, s.z) });
    }
    return out;
  }, []);

  return (
    <>
      <instancedMesh
        ref={(m) => fillInstances(m, lamps.map((l) => ({ x: l.x, y: 2, z: l.z, sx: 1, sy: 1, sz: 1 })))}
        args={[undefined, undefined, lamps.length]}
        castShadow
      >
        <cylinderGeometry args={[0.07, 0.09, 4, 6]} />
        <meshStandardMaterial color={p.night ? "#3a3f44" : "#5d646b"} />
      </instancedMesh>
      <instancedMesh
        ref={(m) => fillInstances(m, lamps.map((l) => ({ x: l.hx, y: 4, z: l.hz, rot: l.rot, sx: 1, sy: 1, sz: 1 })))}
        args={[undefined, undefined, lamps.length]}
      >
        <boxGeometry args={[0.3, 0.12, 0.9]} />
        <meshStandardMaterial color={p.lamp} emissive={p.lamp} emissiveIntensity={p.night ? 2 : 0.2} />
      </instancedMesh>
    </>
  );
}

function Clouds() {
  const puffs = useMemo(() => {
    const rand = mulberry32(4);
    const out: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    for (let c = 0; c < 9; c++) {
      const cx = -40 + rand() * 130;
      const cz = -210 + rand() * 230;
      const cy = 32 + rand() * 12;
      for (let k = 0; k < 4; k++) {
        const s = 3 + rand() * 3;
        out.push({ x: cx + (k - 1.5) * 3.2, y: cy + rand() * 1.5, z: cz + (rand() - 0.5) * 3, sx: s, sy: s * 0.6, sz: s });
      }
    }
    return out;
  }, []);

  return (
    <instancedMesh ref={(m) => fillInstances(m, puffs)} args={[undefined, undefined, puffs.length]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#ffffff" flatShading fog={false} />
    </instancedMesh>
  );
}

/** A dome of stars for the night sky. */
function Stars() {
  const geometry = useMemo(() => {
    const rand = mulberry32(13);
    const pos: number[] = [];
    for (let i = 0; i < 700; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = rand() * Math.PI * 0.42; // upper sky only
      const r = 200;
      pos.push(20 + r * Math.sin(phi) * Math.cos(theta), 25 + r * Math.cos(phi), -55 + r * Math.sin(phi) * Math.sin(theta));
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  }, []);
  return (
    <points geometry={geometry}>
      <pointsMaterial color="#ffffff" size={1.6} sizeAttenuation={false} fog={false} transparent opacity={0.8} />
    </points>
  );
}

/* ───────────── Collision ───────────── */

/** Circles the free-driving car can't pass through: buildings, trees and landmarks. */
export const OBSTACLES: { x: number; z: number; r: number }[] = [
  ...LOTS.map((l) => ({ x: l.x, z: l.z, r: Math.max(l.sx, l.sz) * 0.62 })),
  ...TREES.map((t) => ({ x: t.x, z: t.z, r: 0.7 * t.s })),
  ...plazas.map((p) => ({ x: p.landmark.pos.x, z: p.landmark.pos.z, r: 5.5 })),
];

/** The drivable area — the extent of the city blocks. */
export const BOUNDS = { minX: -55, maxX: 95, minZ: -225, maxZ: 35 };

/* ───────────── World ───────────── */

export function World({ p }: { p: Palette }) {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[20, 0, -90]} receiveShadow>
        <planeGeometry args={[560, 560]} />
        <meshStandardMaterial color={p.grass} />
      </mesh>
      <Road p={p} />
      <Buildings p={p} />
      <Trees p={p} />
      <Lamps p={p} />
      {p.night ? <Stars /> : <Clouds />}
    </>
  );
}

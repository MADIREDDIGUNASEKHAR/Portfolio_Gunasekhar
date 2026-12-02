"use client";

/*
 * Walkers' positions are advanced imperatively inside useFrame (mutable per-frame state, written straight
 * into instance matrices) — the intended R3F pattern. The React Compiler immutability rule doesn't model this.
 */
/* eslint-disable react-hooks/immutability */

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mulberry32 } from "@/lib/utils";
import { curve, curveLength, nearPlaza, ROAD_HALF, sideAt, stopU, WALK_OUTER } from "../route";
import type { Palette } from "./palette";

const SHIRTS = ["#e4572e", "#2e86ab", "#f4d35e", "#3bb273", "#7768ae", "#e15554", "#f2f2f2", "#1d3557", "#ff8fab", "#ffb703", "#4ecdc4"];
const PANTS = ["#2b2d42", "#3d405b", "#5c4d3c", "#1f2937", "#6b7280", "#283c63"];
const SKIN = ["#f1c27d", "#e0ac69", "#c68642", "#8d5524", "#ffdbac", "#a0673c"];

const WALKERS = 40;
const BENCH_SPACING = 15;

interface Person {
  shirt: string;
  pants: string;
  skin: string;
}
interface Walker extends Person {
  u: number;
  dir: 1 | -1;
  side: 1 | -1;
  off: number;
  /** Road fraction per second. */
  speed: number;
  phase: number;
}
interface Seat {
  x: number;
  z: number;
  rot: number;
}
type Sitter = Seat & Person;

const stopPoints = stopU.map((u) => curve.getPointAt(u));
const nearStop = (x: number, z: number, r: number) => stopPoints.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r);

function plan() {
  const rand = mulberry32(77);
  const pick = (list: string[]) => list[Math.floor(rand() * list.length)];
  const person = (): Person => ({ shirt: pick(SHIRTS), pants: pick(PANTS), skin: pick(SKIN) });

  // Walkers stroll the sidewalk (between the kerb lamps and the outer edge), both directions.
  const walkers: Walker[] = Array.from({ length: WALKERS }, () => ({
    ...person(),
    u: 0.02 + rand() * 0.96,
    dir: rand() < 0.5 ? 1 : -1,
    side: rand() < 0.5 ? 1 : -1,
    off: ROAD_HALF + 0.9 + rand() * 0.3,
    speed: (1.1 + rand() * 0.5) / curveLength,
    phase: rand() * Math.PI * 2,
  }));

  // Benches on the sidewalk's outer edge, facing the road; some have people on them.
  const benches: Seat[] = [];
  const sitters: Sitter[] = [];
  const n = Math.floor(curveLength / BENCH_SPACING);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.6) / n;
    const side = i % 2 ? 1 : -1;
    const pt = curve.getPointAt(u);
    const s = sideAt(u).multiplyScalar(side);
    const t = curve.getTangentAt(u);
    const x = pt.x + s.x * (WALK_OUTER - 0.4);
    const z = pt.z + s.z * (WALK_OUTER - 0.4);
    if (nearPlaza(x, z, 1) || nearStop(x, z, 9)) continue;
    const rot = Math.atan2(-s.x, -s.z);
    benches.push({ x, z, rot });
    if (rand() < 0.65) {
      const count = rand() < 0.4 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const lat = count === 2 ? (k ? 0.42 : -0.42) : (rand() - 0.5) * 0.6;
        sitters.push({ ...person(), x: x + t.x * lat, z: z + t.z * lat, rot });
      }
    }
  }
  return { walkers, benches, sitters };
}

/* ───────────── Matrix helper ───────────── */

const dummy = new THREE.Object3D();
const color = new THREE.Color();

/** Places part `i` of `mesh` at a local offset (lx, ly, lz) from a figure standing at (x, z) facing `rot`. */
function put(mesh: THREE.InstancedMesh, i: number, x: number, z: number, rot: number, lx: number, ly: number, lz: number, sx: number, sy: number, sz: number) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  dummy.position.set(x + lx * c + lz * s, ly, z - lx * s + lz * c);
  dummy.rotation.set(0, rot, 0);
  dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}

/* ───────────── People ───────────── */

const BOX = new THREE.BoxGeometry(1, 1, 1);
const HEAD = new THREE.SphereGeometry(0.5, 10, 8);

export function People({ p, still }: { p: Palette; still: boolean }) {
  const { walkers, benches, sitters } = useMemo(() => plan(), []);
  const legs = useRef<THREE.InstancedMesh>(null);
  const torsos = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const seats = useRef<THREE.InstancedMesh>(null);
  const placed = useRef(false);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const tan = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const L = legs.current;
    const T = torsos.current;
    const H = heads.current;
    const B = seats.current;
    if (!L || !T || !H || !B) return;
    const dt = Math.min(delta, 0.05);

    // Static parts once: benches, people sitting on them, everyone's colours.
    if (!placed.current) {
      placed.current = true;
      benches.forEach((b, i) => {
        put(B, i * 4, b.x, b.z, b.rot, 0, 0.45, 0, 1.7, 0.09, 0.5); // seat
        put(B, i * 4 + 1, b.x, b.z, b.rot, 0, 0.8, -0.24, 1.7, 0.42, 0.07); // backrest
        put(B, i * 4 + 2, b.x, b.z, b.rot, -0.7, 0.22, 0, 0.08, 0.44, 0.45); // supports
        put(B, i * 4 + 3, b.x, b.z, b.rot, 0.7, 0.22, 0, 0.08, 0.44, 0.45);
      });
      B.instanceMatrix.needsUpdate = true;
      sitters.forEach((s, k) => {
        const i = WALKERS + k;
        put(T, i, s.x, s.z, s.rot, 0, 0.82, -0.08, 0.42, 0.58, 0.25);
        put(H, i, s.x, s.z, s.rot, 0, 1.28, -0.06, 0.3, 0.32, 0.3);
        const l = WALKERS * 2 + k * 4;
        for (const [j, lx] of [-0.1, 0.1].entries()) {
          put(L, l + j * 2, s.x, s.z, s.rot, lx, 0.52, 0.18, 0.15, 0.15, 0.45); // thigh
          put(L, l + j * 2 + 1, s.x, s.z, s.rot, lx, 0.26, 0.4, 0.15, 0.5, 0.16); // shin
        }
        T.setColorAt(i, color.set(s.shirt));
        H.setColorAt(i, color.set(s.skin));
        for (let j = 0; j < 4; j++) L.setColorAt(l + j, color.set(s.pants));
      });
      walkers.forEach((w, i) => {
        T.setColorAt(i, color.set(w.shirt));
        H.setColorAt(i, color.set(w.skin));
        L.setColorAt(i * 2, color.set(w.pants));
        L.setColorAt(i * 2 + 1, color.set(w.pants));
      });
    } else if (still) {
      return;
    }

    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      if (!still) {
        w.u += w.dir * w.speed * dt;
        if (w.u > 0.995 || w.u < 0.005) {
          w.dir = w.dir === 1 ? -1 : 1;
          w.u = THREE.MathUtils.clamp(w.u, 0.005, 0.995);
        }
        w.phase += dt * 7;
      }
      curve.getPointAt(w.u, pos);
      curve.getTangentAt(w.u, tan);
      const sx = tan.z * w.side;
      const sz = -tan.x * w.side;
      const x = pos.x + sx * w.off;
      const z = pos.z + sz * w.off;
      const rot = Math.atan2(tan.x * w.dir, tan.z * w.dir);
      const swing = Math.sin(w.phase) * 0.18;
      const bob = Math.abs(Math.cos(w.phase)) * 0.04;
      put(L, i * 2, x, z, rot, -0.1, 0.42, swing, 0.15, 0.84, 0.17);
      put(L, i * 2 + 1, x, z, rot, 0.1, 0.42, -swing, 0.15, 0.84, 0.17);
      put(T, i, x, z, rot, 0, 1.12 + bob, 0, 0.42, 0.6, 0.25);
      put(H, i, x, z, rot, 0, 1.6 + bob, 0, 0.3, 0.32, 0.3);
    }
    for (const m of [L, T, H]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  });

  const people = WALKERS + sitters.length;
  return (
    <>
      <instancedMesh ref={legs} args={[BOX, undefined, WALKERS * 2 + sitters.length * 4]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={torsos} args={[BOX, undefined, people]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[HEAD, undefined, people]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={seats} args={[BOX, undefined, benches.length * 4]} castShadow receiveShadow frustumCulled={false}>
        <meshStandardMaterial color={p.night ? "#5a3b22" : "#9a6a3f"} roughness={0.8} />
      </instancedMesh>
    </>
  );
}

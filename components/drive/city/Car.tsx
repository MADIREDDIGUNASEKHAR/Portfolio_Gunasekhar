"use client";

import { RoundedBox } from "@react-three/drei";
import type { Ref } from "react";
import type * as THREE from "three";
import { CAR_COLOR, type Palette } from "./palette";

/** Named parts the rig animates: "body" leans, every "spin" rolls, every "steer" turns. */
export const CAR_PARTS = { body: "body", spin: "spin", steer: "steer" } as const;

const WHEELS: { x: number; z: number; front: boolean }[] = [
  { x: -0.92, z: 1.15, front: true },
  { x: 0.92, z: 1.15, front: true },
  { x: -0.92, z: -1.15, front: false },
  { x: 0.92, z: -1.15, front: false },
];

/** A chunky low-poly EV. Faces +Z. */
export function Car({ p, ref }: { p: Palette; ref: Ref<THREE.Group> }) {
  return (
    <group ref={ref}>
      <group name={CAR_PARTS.body}>
        {/* Lower body */}
        <RoundedBox args={[1.9, 0.62, 3.7]} radius={0.16} smoothness={3} position={[0, 0.72, 0]} castShadow>
          <meshStandardMaterial color={CAR_COLOR} roughness={0.45} />
        </RoundedBox>
        {/* Cabin */}
        <RoundedBox args={[1.6, 0.62, 2]} radius={0.14} smoothness={3} position={[0, 1.32, -0.25]} castShadow>
          <meshStandardMaterial color={p.cabin} roughness={0.6} />
        </RoundedBox>
        {/* Glass band around the cabin */}
        <mesh position={[0, 1.36, -0.25]}>
          <boxGeometry args={[1.63, 0.34, 1.75]} />
          <meshStandardMaterial color="#1c2530" roughness={0.2} metalness={0.3} />
        </mesh>
        {/* Front and rear glass */}
        <mesh position={[0, 1.36, 0.76]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[1.4, 0.4, 0.04]} />
          <meshStandardMaterial color="#1c2530" roughness={0.2} metalness={0.3} />
        </mesh>
        {/* Roof rack */}
        <mesh position={[0, 1.68, -0.3]} castShadow>
          <boxGeometry args={[1.3, 0.06, 1.4]} />
          <meshStandardMaterial color="#2b2f33" />
        </mesh>
        {/* Lights */}
        {[-0.62, 0.62].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.82, 1.86]}>
              <boxGeometry args={[0.42, 0.16, 0.04]} />
              <meshStandardMaterial color="#fffbe8" emissive="#fff4cc" emissiveIntensity={p.night ? 3 : 0.6} />
            </mesh>
            <mesh position={[x, 0.82, -1.86]}>
              <boxGeometry args={[0.42, 0.16, 0.04]} />
              <meshStandardMaterial color="#ff3b30" emissive="#ff2a1f" emissiveIntensity={p.night ? 2.5 : 0.5} />
            </mesh>
          </group>
        ))}
        {/* Bumpers */}
        {[1.84, -1.84].map((z) => (
          <mesh key={z} position={[0, 0.5, z]}>
            <boxGeometry args={[1.7, 0.18, 0.1]} />
            <meshStandardMaterial color="#2b2f33" />
          </mesh>
        ))}
      </group>

      {WHEELS.map((w, i) => {
        const wheel = (
          <group name={CAR_PARTS.spin}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.4, 0.4, 0.32, 16]} />
              <meshStandardMaterial color="#1a1b1d" roughness={0.9} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[w.x > 0 ? 0.165 : -0.165, 0, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.02, 12]} />
              <meshStandardMaterial color="#c9ccd1" metalness={0.4} roughness={0.4} />
            </mesh>
          </group>
        );
        return (
          <group key={i} position={[w.x, 0.4, w.z]}>
            {w.front ? (
              <group name={CAR_PARTS.steer}>
                {wheel}
              </group>
            ) : (
              wheel
            )}
          </group>
        );
      })}

      {p.night && <pointLight position={[0, 1, 4]} color="#fff2c8" intensity={30} distance={22} decay={1.6} />}
    </group>
  );
}

"use client";

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { motion } from "motion/react";
import { getProject } from "@/data/projects";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { curve, curveLength, headingAt, PLAZA_RADIUS, plazas, stopU, WALK_OUTER } from "../route";
import { type LandmarkKind, stops } from "../stops";
import type { Palette } from "./palette";
import { posterTexture } from "./poster";
import { BOARD_PX, ProjectBoard } from "./ProjectBoard";

interface Mats {
  base: THREE.Material;
  accent: THREE.Material;
}

/** Marks every mesh under a group as casting and receiving shadows. */
const shadowed = (g: THREE.Group | null) =>
  g?.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });

function Shape({ kind, m }: { kind: LandmarkKind; m: Mats }) {
  switch (kind) {
    case "hq":
      return (
        <>
          <mesh position={[0, 5, 0]} material={m.base}>
            <boxGeometry args={[4, 10, 4]} />
          </mesh>
          <mesh position={[0, 10.6, 0]} material={m.accent}>
            <boxGeometry args={[3, 1.2, 3]} />
          </mesh>
          <mesh position={[0, 12.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.accent}>
            <torusGeometry args={[1.4, 0.16, 8, 40]} />
          </mesh>
        </>
      );
    case "about":
      return (
        <>
          <mesh position={[0, 1.5, 0]} material={m.base}>
            <boxGeometry args={[4.4, 3, 4]} />
          </mesh>
          <mesh position={[0, 4, 0]} rotation={[0, Math.PI / 4, 0]} material={m.accent}>
            <coneGeometry args={[3.4, 2, 4]} />
          </mesh>
        </>
      );
    case "depot":
      return (
        <>
          <mesh position={[0, 1.3, -1.2]} material={m.base}>
            <boxGeometry args={[8, 2.6, 4.5]} />
          </mesh>
          <mesh position={[0, 2.75, 0.6]} material={m.accent}>
            <boxGeometry args={[8.6, 0.25, 3]} />
          </mesh>
          {[-2.6, 0, 2.6].map((x) => (
            <mesh key={x} position={[x, 0.75, 2.2]} material={m.accent}>
              <boxGeometry args={[0.45, 1.5, 0.45]} />
            </mesh>
          ))}
        </>
      );
    case "geofence":
      return (
        <>
          <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.accent}>
            <torusGeometry args={[4, 0.1, 6, 64]} />
          </mesh>
          <mesh position={[0, 1.7, 0]} rotation={[Math.PI, 0, 0]} material={m.accent}>
            <coneGeometry args={[0.7, 1.8, 16]} />
          </mesh>
          <mesh position={[0, 2.8, 0]} material={m.accent}>
            <sphereGeometry args={[0.8, 16, 12]} />
          </mesh>
        </>
      );
    case "hotel":
      return (
        <>
          {[4.2, 3.6, 3].map((w, i) => (
            <mesh key={w} position={[0, 1.6 + i * 3.2, 0]} material={i === 2 ? m.accent : m.base}>
              <boxGeometry args={[w, 3.2, w]} />
            </mesh>
          ))}
        </>
      );
    case "agent":
      return (
        <>
          <mesh position={[0, 2.75, 0]} material={m.base}>
            <boxGeometry args={[3.4, 5.5, 3.4]} />
          </mesh>
          <mesh position={[0, 7.6, 0]} material={m.accent}>
            <octahedronGeometry args={[1.3]} />
          </mesh>
        </>
      );
    case "trading":
      return (
        <>
          {[3, 5, 7.5].map((h, i) => (
            <mesh key={h} position={[(i - 1) * 1.7, h / 2, 0]} material={i === 2 ? m.accent : m.base}>
              <boxGeometry args={[1.4, h, 1.4]} />
            </mesh>
          ))}
        </>
      );
    case "skills":
      return (
        <>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, 0.55 + i * 1.15, 0]} rotation={[0, i * 0.3, 0]} material={i % 2 ? m.accent : m.base}>
              <boxGeometry args={[3.4, 1.1, 3.4]} />
            </mesh>
          ))}
        </>
      );
    case "principles":
      return (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[Math.cos((i * Math.PI) / 3) * 2.4, 2.1, Math.sin((i * Math.PI) / 3) * 2.4]} material={m.base}>
              <cylinderGeometry args={[0.32, 0.32, 4.2, 10]} />
            </mesh>
          ))}
          <mesh position={[0, 4.35, 0]} material={m.accent}>
            <cylinderGeometry args={[3, 3, 0.35, 6]} />
          </mesh>
        </>
      );
    case "contact":
      return (
        <>
          <mesh position={[0, 5.5, 0]} material={m.base}>
            <cylinderGeometry args={[0.1, 0.4, 11, 8]} />
          </mesh>
          <mesh position={[0, 11.3, 0]} material={m.accent}>
            <sphereGeometry args={[0.45, 16, 12]} />
          </mesh>
          {[4, 7].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.accent}>
              <torusGeometry args={[1.3 - y * 0.08, 0.06, 6, 32]} />
            </mesh>
          ))}
        </>
      );
  }
}

/** Pulsing ring around the plaza of the stop the car is at. */
function ActiveRing({ active }: { active: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const k = (clock.elapsedTime * 0.6) % 1;
    if (mesh.current) mesh.current.scale.setScalar(1 + k * 0.12);
    if (mat.current) mat.current.opacity = 0.9 * (1 - k);
  });
  const { center } = plazas[active];
  return (
    <mesh ref={mesh} position={[center.x, 0.15, center.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[PLAZA_RADIUS - 0.2, PLAZA_RADIUS + 0.2, 72]} />
      <meshBasicMaterial ref={mat} color={stops[active].color} transparent depthWrite={false} />
    </mesh>
  );
}

/* ───────────── Overhead stop signs ───────────── */

function signTexture(index: number, label: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1024, 160);
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 60px ${font}`;
  const text = `${String(index + 1).padStart(2, "0")}   ${label.toUpperCase()}`;
  ctx.textAlign = "center";
  ctx.fillText(text, 512, 84);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** A gateway over the road just past each stop, in the stop's colour, naming it. Past, not before,
 *  so it never stands between the parked camera and the billboard. */
function Gantry({ index, p }: { index: number; p: Palette }) {
  const stop = stops[index];
  const texture = useMemo(() => signTexture(index, stop.label, stop.color), [index, stop]);
  const u = Math.min(stopU[index] + 4 / curveLength, 0.999);
  const pt = curve.getPointAt(u);
  const span = WALK_OUTER + 0.4;
  return (
    <group position={[pt.x, 0, pt.z]} rotation={[0, headingAt(u), 0]} ref={shadowed}>
      {[-span, span].map((x) => (
        <mesh key={x} position={[x, 3.7, 0]}>
          <boxGeometry args={[0.5, 7.4, 0.5]} />
          <meshStandardMaterial color={stop.color} />
        </mesh>
      ))}
      <mesh position={[0, 7.1, 0]}>
        <boxGeometry args={[span * 2 + 0.5, 1.3, 0.5]} />
        <meshStandardMaterial color={stop.color} />
      </mesh>
      {/* Sign faces the oncoming car (−Z) */}
      <mesh position={[0, 7.1, -0.26]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[span * 2, 1.25]} />
        <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={p.night ? 0.7 : 0.1} />
      </mesh>
    </group>
  );
}

/* ───────────── Billboards ───────────── */

/** Board face size in world units; the live card's CSS pixels are scaled to fit it exactly. */
const FACE = { w: 9, h: 5.06 };
/** drei <Html transform> renders 1 CSS px as distanceFactor / 400 world units. */
const BOARD_DISTANCE_FACTOR = (FACE.w / BOARD_PX.w) * 400;

function Billboard({
  index,
  p,
  live,
  onSelect,
  onOpen,
}: {
  index: number;
  p: Palette;
  /** Show the real classic project card on this board (only while parked at it). */
  live: boolean;
  onSelect: (index: number) => void;
  onOpen: (href: string) => void;
}) {
  const stop = stops[index];
  const project = live && stop.project ? getProject(stop.project) : undefined;
  const texture = useMemo(() => posterTexture(stop, index), [stop, index]);
  const { pos, rot } = plazas[index].billboard;
  const frame = p.night ? "#1c1f23" : "#2b2f35";
  return (
    <group
      position={pos}
      rotation={[0, rot, 0]}
      ref={shadowed}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(index);
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      {[-3, 3].map((x) => (
        <mesh key={x} position={[x, 1.3, -0.1]}>
          <boxGeometry args={[0.35, 2.6, 0.35]} />
          <meshStandardMaterial color={frame} />
        </mesh>
      ))}
      <mesh position={[0, 5.2, -0.1]}>
        <boxGeometry args={[9.5, 5.5, 0.3]} />
        <meshStandardMaterial color={frame} />
      </mesh>
      <mesh position={[0, 5.2, 0.06]}>
        <planeGeometry args={[FACE.w, FACE.h]} />
        <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={p.night ? 0.85 : 0.12} />
      </mesh>
      {project && (
        // Below the HUD (z-10) but above the canvas.
        <Html transform position={[0, 5.2, 0.08]} distanceFactor={BOARD_DISTANCE_FACTOR} zIndexRange={[5, 0]}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
            <ProjectBoard project={project} onOpen={onOpen} />
          </motion.div>
        </Html>
      )}
    </group>
  );
}

export function Landmarks({
  p,
  active,
  live,
  onSelect,
  onOpen,
}: {
  p: Palette;
  active: number;
  /** Index of the billboard showing its live card, or -1. */
  live: number;
  onSelect: (index: number) => void;
  onOpen: (href: string) => void;
}) {
  const mats = useMemo(() => {
    const base = new THREE.MeshStandardMaterial({ color: p.landmark, roughness: 0.7, flatShading: true });
    return stops.map<Mats>((stop) => ({
      base,
      accent: new THREE.MeshStandardMaterial({
        color: stop.color,
        emissive: stop.color,
        emissiveIntensity: p.night ? 0.45 : 0.05,
        roughness: 0.5,
        flatShading: true,
      }),
    }));
  }, [p]);

  return (
    <>
      {stops.map((stop, i) => {
        const { center, landmark } = plazas[i];
        return (
          <group key={stop.id}>
            <mesh position={[center.x, 0.06, center.z]} receiveShadow>
              <cylinderGeometry args={[PLAZA_RADIUS, PLAZA_RADIUS, 0.12, 64]} />
              <meshStandardMaterial color={p.pad} />
            </mesh>
            <group position={landmark.pos} rotation={[0, landmark.facing, 0]} scale={1.25} ref={shadowed}>
              <Shape kind={stop.kind} m={mats[i]} />
            </group>
            <Billboard index={i} p={p} live={live === i} onSelect={onSelect} onOpen={onOpen} />
            {i > 0 && <Gantry index={i} p={p} />}
          </group>
        );
      })}
      <ActiveRing active={active} />
    </>
  );
}

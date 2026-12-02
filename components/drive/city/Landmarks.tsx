"use client";

import { Html, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { motion } from "motion/react";
import { siteConfig } from "@/config/site";
import { experience } from "@/data/experience";
import { getProject } from "@/data/projects";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { curve, curveLength, headingAt, PLAZA_RADIUS, plazas, stopU, WALK_OUTER } from "../route";
import { type LandmarkKind, stops } from "../stops";
import type { Palette } from "./palette";
import { posterTexture } from "./poster";
import { BOARD_PX, ProjectBoard } from "./ProjectBoard";
import { SectionBoard } from "./SectionBoards";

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
    case "office":
      // Corporate tower with a set-back crown
      return (
        <>
          <mesh position={[0, 4.5, 0]} material={m.base}>
            <boxGeometry args={[4.2, 9, 4.2]} />
          </mesh>
          <mesh position={[0, 9.9, 0]} material={m.base}>
            <boxGeometry args={[3.2, 1.8, 3.2]} />
          </mesh>
          <mesh position={[0, 11.1, 0]} material={m.accent}>
            <boxGeometry args={[3.4, 0.5, 3.4]} />
          </mesh>
          {[2.2, 4.4, 6.6].map((y) => (
            <mesh key={y} position={[0, y, 0]} material={m.accent}>
              <boxGeometry args={[4.3, 0.12, 4.3]} />
            </mesh>
          ))}
        </>
      );
    case "studio":
      // Low startup studio with a rising chart on the roof
      return (
        <>
          <mesh position={[0, 1.4, 0]} material={m.base}>
            <boxGeometry args={[6, 2.8, 4]} />
          </mesh>
          {[0.8, 1.4, 1.1, 2, 2.8].map((h, i) => (
            <mesh key={i} position={[(i - 2) * 1.1, 2.8 + h / 2, 0]} material={m.accent}>
              <boxGeometry args={[0.7, h, 0.7]} />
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
  const text = `${String(index + 1).padStart(2, "0")}   ${label.toUpperCase()}`;
  // Shrink long labels (company · role) until they fit the sign with a margin.
  let size = 60;
  do ctx.font = `700 ${size}px ${font}`;
  while (ctx.measureText(text).width > 940 && --size > 30);
  ctx.textAlign = "center";
  ctx.fillText(text, 512, 84);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** A gateway over the road just past each stop, in the stop's colour, naming it. Past, not before,
 *  so it never stands between the parked camera and the billboard. */
/** Arch text: the stop's name, plus the role for experience stops (current role uses the site's title). */
function gantryLabel(stop: (typeof stops)[number]) {
  const role = stop.experience ? experience.find((e) => e.id === stop.experience) : undefined;
  if (!role) return stop.label;
  return `${stop.label} · ${role.current ? siteConfig.currentRole.title : role.role}`;
}

function Gantry({ index, p }: { index: number; p: Palette }) {
  const stop = stops[index];
  const texture = useMemo(() => signTexture(index, gantryLabel(stop), stop.color), [index, stop]);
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

/**
 * Board face in world units, and the height of its centre. The live card's CSS pixels are scaled to fit
 * the face exactly; the camera frames this face when parked (see CityScene).
 */
export const BOARD = { w: 9, h: 5.06, y: 5.4 };
/** Corner radius matching the classic card's rounded-[34px] at 1280px wide. */
const FACE_RADIUS = (34 / BOARD_PX.w) * BOARD.w;
/** drei <Html transform> renders 1 CSS px as distanceFactor / 400 world units. */
const BOARD_DISTANCE_FACTOR = (BOARD.w / BOARD_PX.w) * 400;
const BEZEL = 0.22;
const RIM = 0.09;
/** Bottom edge of the bezel — where the posts end. */
const BOARD_BOTTOM = BOARD.y - BOARD.h / 2 - BEZEL;

/** A flat rounded rectangle with 0..1 UVs across it, for the poster face. */
function roundedPlane(w: number, h: number, r: number) {
  const x = -w / 2;
  const y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(shape, 6);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x) / w, (pos.getY(i) - y) / h);
  return g;
}

const posterFace = roundedPlane(BOARD.w, BOARD.h, FACE_RADIUS);

function Billboard({
  index,
  p,
  live,
  onSelect,
  onOpen,
}: {
  index: number;
  p: Palette;
  /** Show the live classic-style board (only while parked at it). */
  live: boolean;
  onSelect: (index: number) => void;
  onOpen: (href: string) => void;
}) {
  const stop = stops[index];
  const project = live && stop.project ? getProject(stop.project) : undefined;
  const texture = useMemo(() => posterTexture(stop, index), [stop, index]);
  const { pos, rot } = plazas[index].billboard;
  const metal = p.night ? "#202428" : "#2f343a";
  const bezelW = BOARD.w + BEZEL * 2;
  const bezelH = BOARD.h + BEZEL * 2;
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
      {/* Slim posts on base plates */}
      {[-2.9, 2.9].map((x) => (
        <group key={x} position={[x, 0, -0.18]}>
          <mesh position={[0, BOARD_BOTTOM / 2, 0]}>
            <cylinderGeometry args={[0.11, 0.13, BOARD_BOTTOM, 12]} />
            <meshStandardMaterial color={metal} metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[0.7, 0.12, 0.7]} />
            <meshStandardMaterial color={metal} />
          </mesh>
        </group>
      ))}

      {/* Rim in the stop's colour, glowing at night, behind a rounded graphite bezel */}
      <RoundedBox args={[bezelW + RIM * 2, bezelH + RIM * 2, 0.2]} radius={FACE_RADIUS + BEZEL + RIM} smoothness={4} position={[0, BOARD.y, -0.14]}>
        <meshStandardMaterial color={stop.color} emissive={stop.color} emissiveIntensity={p.night ? 0.9 : 0.15} />
      </RoundedBox>
      <RoundedBox args={[bezelW, bezelH, 0.26]} radius={FACE_RADIUS + BEZEL} smoothness={4} position={[0, BOARD.y, -0.08]}>
        <meshStandardMaterial color={metal} roughness={0.6} />
      </RoundedBox>

      {/* Lamps leaning over the top edge, lit at night */}
      {[-2.6, 2.6].map((x) => (
        <group key={x} position={[x, BOARD.y + bezelH / 2, 0]}>
          <mesh position={[0, 0.25, 0.25]} rotation={[0.5, 0, 0]}>
            <boxGeometry args={[0.08, 0.08, 0.7]} />
            <meshStandardMaterial color={metal} />
          </mesh>
          <mesh position={[0, 0.38, 0.6]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[0.7, 0.12, 0.28]} />
            <meshStandardMaterial color="#fff3cf" emissive="#fff3cf" emissiveIntensity={p.night ? 2.2 : 0.2} />
          </mesh>
        </group>
      ))}

      {/* Poster face — hidden under the live board so its corners never peek out */}
      {!live && (
        <mesh geometry={posterFace} position={[0, BOARD.y, 0.07]}>
          <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={p.night ? 0.85 : 0.12} />
        </mesh>
      )}
      {live && (
        // Below the HUD (z-10) but above the canvas.
        <Html transform position={[0, BOARD.y, 0.08]} distanceFactor={BOARD_DISTANCE_FACTOR} zIndexRange={[5, 0]}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
            {project ? <ProjectBoard project={project} onOpen={onOpen} /> : <SectionBoard stop={stop} index={index} />}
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

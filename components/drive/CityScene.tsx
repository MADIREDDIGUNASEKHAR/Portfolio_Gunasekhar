"use client";

/*
 * The car, camera and sun are moved imperatively inside useFrame — the intended R3F pattern,
 * which avoids re-rendering React every frame. The React Compiler immutability rule doesn't model this.
 */
/* eslint-disable react-hooks/immutability */

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { clamp, easeInOut } from "@/lib/utils";
import { Car, CAR_PARTS } from "./city/Car";
import { People } from "./city/People";
import { BOARD, Landmarks } from "./city/Landmarks";
import { type Palette, PALETTES, type TimeOfDay } from "./city/palette";
import { BOUNDS, OBSTACLES, World } from "./city/World";
import type { DriveControl } from "./control";
import { curve, curveLength, INTRO_EYE, plazas, stopU, uAt } from "./route";

const WHEEL_RADIUS = 0.4;
const CAR_RADIUS = 1.2;

/** Free-drive handling. Speeds in units/second. */
const MAX_SPEED = 18;
const MAX_REVERSE = 7;
const ACCEL = 12;
const BRAKE = 28;
const ROLL_DRAG = 1.4;
const TURN_RATE = 1.9;

/** How close (to the road point of a stop) a free-driven car must be to count as "at" that stop. */
const STOP_REACH = 12;

const stopPoints = stopU.map((u) => curve.getPointAt(u));

/** Shortest-path interpolation between two angles. */
function lerpAngle(a: number, b: number, t: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

/**
 * Moves the car — along the road at the scroll position ("rail"), or under the visitor's control ("free") —
 * and flies the camera: intro fly-in, chase, a billboard view at each stop, plus drag-to-look.
 */
function Rig({
  progress,
  control,
  p,
  isMobile,
  reducedMotion,
  onReady,
  onFreeStop,
}: {
  progress: RefObject<number>;
  control: RefObject<DriveControl>;
  p: Palette;
  isMobile: boolean;
  reducedMotion: boolean;
  onReady: () => void;
  onFreeStop: (index: number) => void;
}) {
  const car = useRef<THREE.Group>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  // On phones the info card covers the lower part of the screen — frame everything higher up.
  useEffect(() => {
    const { width: w, height: h } = size;
    if (isMobile) camera.setViewOffset(w, h, 0, h * 0.22, w, h);
    else camera.clearViewOffset();
    return () => camera.clearViewOffset();
  }, [camera, size, isMobile]);

  const st = useMemo(
    () => ({
      t: 0,
      u: -1,
      steer: 0,
      /** Free-drive pose; null while on the rail. */
      free: null as null | { x: number; z: number; h: number; v: number },
      /** Pose to blend away from after leaving free drive (1 → 0). */
      blend: 0,
      from: { x: 0, z: 0, h: 0 },
      freeStop: -1,
      pos: new THREE.Vector3(),
      fwd: new THREE.Vector3(),
      want: new THREE.Vector3(),
      look: new THREE.Vector3(),
      target: new THREE.Vector3(),
      ahead: new THREE.Vector3(),
      tmp: new THREE.Vector3(),
      parts: null as null | { body?: THREE.Object3D; spin: THREE.Object3D[]; steer: THREE.Object3D[] },
    }),
    [],
  );

  useFrame((_, delta) => {
    const root = car.current;
    const ctl = control.current;
    if (!root) return;
    if (!st.parts) {
      st.parts = { body: root.getObjectByName(CAR_PARTS.body), spin: [], steer: [] };
      root.traverse((o) => {
        if (o.name === CAR_PARTS.spin) st.parts!.spin.push(o);
        if (o.name === CAR_PARTS.steer) st.parts!.steer.push(o);
      });
    }
    const dt = Math.min(delta, 0.05);
    const first = st.u < 0;
    const { pos, fwd } = st;
    let heading: number;
    let moved: number;
    let steerTarget: number;
    let intro = 0;
    let railS = 0;

    if (ctl.mode === "free") {
      /* ── Free drive ── */
      if (!st.free) st.free = { x: root.position.x, z: root.position.z, h: root.rotation.y, v: 0 };
      const f = st.free;
      const k = ctl.keys;
      const throttle = (k.up ? 1 : 0) - (k.down ? 1 : 0);
      const turn = (k.left ? 1 : 0) - (k.right ? 1 : 0);
      if (throttle > 0) f.v += (f.v < 0 ? BRAKE : ACCEL) * dt;
      else if (throttle < 0) f.v -= (f.v > 0 ? BRAKE : ACCEL * 0.6) * dt;
      else f.v -= f.v * ROLL_DRAG * dt;
      if (!throttle && Math.abs(f.v) < 0.05) f.v = 0;
      f.v = clamp(f.v, -MAX_REVERSE, MAX_SPEED);
      // Turning scales with speed (and flips in reverse, like a real car)
      f.h += turn * TURN_RATE * clamp(f.v / 8, -1, 1) * dt;

      let nx = f.x + Math.sin(f.h) * f.v * dt;
      let nz = f.z + Math.cos(f.h) * f.v * dt;
      let bumped = false;
      for (const o of OBSTACLES) {
        const dx = nx - o.x;
        const dz = nz - o.z;
        const min = o.r + CAR_RADIUS;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 1e-3;
          nx = o.x + (dx / d) * min;
          nz = o.z + (dz / d) * min;
          bumped = true;
        }
      }
      if (bumped) f.v *= 0.55;
      f.x = clamp(nx, BOUNDS.minX, BOUNDS.maxX);
      f.z = clamp(nz, BOUNDS.minZ, BOUNDS.maxZ);

      pos.set(f.x, 0, f.z);
      heading = f.h;
      fwd.set(Math.sin(f.h), 0, Math.cos(f.h));
      moved = f.v * dt;
      steerTarget = turn * 0.45;

      // Report the stop the car has pulled up to
      let at = -1;
      stopPoints.forEach((sp, i) => {
        if (at < 0 && (sp.x - f.x) ** 2 + (sp.z - f.z) ** 2 < STOP_REACH ** 2) at = i;
      });
      if (at !== st.freeStop) {
        st.freeStop = at;
        onFreeStop(at);
      }
    } else {
      /* ── Rail: follow the road at the scroll position ── */
      if (st.free) {
        // Just handed back from free drive: the scroll was moved to the nearest road point, so snap to it
        // and blend the car's pose from where the visitor left it.
        st.from = { x: st.free.x, z: st.free.z, h: st.free.h };
        st.blend = 1;
        st.free = null;
        st.t = progress.current;
        if (st.freeStop !== -1) {
          st.freeStop = -1;
          onFreeStop(-1);
        }
      }
      // progress runs from −1 (top of the intro fly-in) through 0 (first stop) to LAST.
      st.t = reducedMotion || first ? progress.current : THREE.MathUtils.damp(st.t, progress.current, 4, dt);
      railS = Math.max(st.t, 0);
      intro = easeInOut(clamp(-st.t));
      const u = uAt(railS);
      curve.getPointAt(u, pos);
      curve.getTangentAt(u, fwd);
      heading = Math.atan2(fwd.x, fwd.z);
      moved = first ? 0 : (u - st.u) * curveLength;
      st.u = u;

      // Steering follows the road's curvature just ahead
      curve.getTangentAt(Math.min(u + 6 / curveLength, 1), st.ahead);
      steerTarget = clamp(Math.atan2(fwd.z * st.ahead.x - fwd.x * st.ahead.z, fwd.dot(st.ahead)) * 1.6, -0.45, 0.45);

      if (st.blend > 0) {
        st.blend = Math.max(0, st.blend - dt * 1.6);
        const b = easeInOut(st.blend);
        pos.x = THREE.MathUtils.lerp(pos.x, st.from.x, b);
        pos.z = THREE.MathUtils.lerp(pos.z, st.from.z, b);
        heading = lerpAngle(heading, st.from.h, b);
        fwd.set(Math.sin(heading), 0, Math.cos(heading));
      }
    }

    st.steer = THREE.MathUtils.damp(st.steer, steerTarget, 6, dt);
    const speed = clamp(Math.abs(moved) / Math.max(dt, 1e-3) / 18);
    root.position.copy(pos);
    root.rotation.set(0, heading, 0);
    ctl.speed = speed;
    ctl.car.x = pos.x;
    ctl.car.z = pos.z;
    // Positive steer turns toward the car's +X, so the body rolls the other way (positive Z tilts the roof to −X).
    if (st.parts.body) st.parts.body.rotation.z = st.steer * 0.12 * speed;
    for (const w of st.parts.spin) w.rotation.x += moved / WHEEL_RADIUS;
    for (const w of st.parts.steer) w.rotation.y = st.steer;

    /* ── Camera ── */
    // 1. Chase from behind. On the rail, ride the road itself so the camera stays over open street on bends.
    const back = isMobile ? 12.5 : 11;
    if (ctl.mode === "rail" && st.blend === 0) {
      const uBack = st.u - back / curveLength;
      curve.getPointAt(Math.max(uBack, 0), st.want);
      if (uBack < 0) st.want.addScaledVector(curve.getTangentAt(0), uBack * curveLength);
    } else {
      st.want.copy(pos).addScaledVector(fwd, -back);
    }
    st.want.y = isMobile ? 5.6 : 4.8;
    st.target.copy(pos).addScaledVector(fwd, 9);
    st.target.y = 1;

    if (ctl.mode === "rail") {
      // 2. Parked at a stop: square up to its billboard, close enough that it fills most of the screen
      //    width (nearly all of it on phones) while still fitting the height between the HUD bars.
      const near = Math.round(railS);
      const f = easeInOut(clamp(1 - Math.abs(railS - near) * 2.5)) * (1 - st.blend);
      const board = plazas[near].billboard;
      const cam = camera as THREE.PerspectiveCamera;
      const tanV = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
      // Fractions of the screen the board (with its bezel) may take: width, and height between the HUD bars.
      const fitWidth = BOARD.w / 2 / (tanV * cam.aspect) / (isMobile ? 0.9 : 0.66);
      const fitHeight = (BOARD.h / 2 + 0.4) / tanV / 0.62;
      const dist = Math.max(fitWidth, fitHeight);
      st.tmp.copy(board.pos).addScaledVector(board.normal, dist);
      st.tmp.y = BOARD.y;
      st.want.lerp(st.tmp, f);
      st.tmp.copy(board.pos);
      // On desktop, nudge the board ~4% above centre: the navbar is shorter than the card + controls below.
      st.tmp.y = isMobile ? BOARD.y : BOARD.y - 0.08 * dist * tanV;
      st.target.lerp(st.tmp, f);

      // 3. Intro: start high above the first stop, looking out toward the horizon so the title sits
      //    over sky rather than buildings, and fly down as the visitor scrolls in.
      if (intro > 0) {
        st.tmp.copy(pos).addScaledVector(fwd, -INTRO_EYE.back);
        st.tmp.y = INTRO_EYE.height;
        st.want.lerp(st.tmp, intro);
        st.tmp.copy(pos).addScaledVector(fwd, 80);
        st.tmp.y = 2;
        st.target.lerp(st.tmp, intro);
      }
    }

    // 4. Drag to look: swing the camera around what it's looking at; eases back on release.
    const look = ctl.look;
    if (!look.dragging) {
      look.yaw = THREE.MathUtils.damp(look.yaw, 0, 3, dt);
      look.pitch = THREE.MathUtils.damp(look.pitch, 0, 3, dt);
    }
    if (look.yaw || look.pitch) {
      st.tmp.copy(st.want).sub(st.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, look.yaw);
      st.want.copy(st.target).add(st.tmp);
      st.want.y = Math.max(1.5, st.want.y + look.pitch * 10);
    }

    if (first || reducedMotion) {
      camera.position.copy(st.want);
      st.look.copy(st.target);
    } else {
      const k = 1 - Math.exp(-6 * dt);
      camera.position.lerp(st.want, k);
      st.look.lerp(st.target, k);
    }
    camera.lookAt(st.look);

    // Keep the shadow-casting sun centred on the car so shadows stay crisp around it.
    if (sun.current) {
      sun.current.position.set(pos.x + 18, p.sunHeight, pos.z + 12);
      sun.current.target.position.copy(pos);
      sun.current.target.updateMatrixWorld();
    }
    if (first) onReady();
  });

  const shadowSize = isMobile ? 1024 : 2048;
  return (
    <>
      <directionalLight
        ref={sun}
        intensity={p.sun}
        color={p.sunColor}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-35}
        shadow-camera-right={35}
        shadow-camera-top={35}
        shadow-camera-bottom={-35}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <Car p={p} ref={car} />
    </>
  );
}

export default function CityScene({
  time,
  progress,
  control,
  active,
  isMobile,
  reducedMotion,
  onReady,
  onFreeStop,
  onSelectStop,
  liveBoard,
  onOpen,
}: {
  time: TimeOfDay;
  progress: RefObject<number>;
  control: RefObject<DriveControl>;
  active: number;
  isMobile: boolean;
  reducedMotion: boolean;
  onReady: () => void;
  onFreeStop: (index: number) => void;
  onSelectStop: (index: number) => void;
  /** Billboard to show its live classic card on, or -1. */
  liveBoard: number;
  onOpen: (href: string) => void;
}) {
  const p = PALETTES[time];
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));

  return (
    <Canvas
      dpr={dpr}
      shadows
      flat
      camera={{ fov: isMobile ? 62 : 50, near: 0.1, far: 320 }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <fog attach="fog" args={[p.horizon, p.night ? 30 : 45, p.night ? 120 : 150]} />
      <ambientLight intensity={p.ambient} />
      <hemisphereLight args={[p.hemiSky, p.grass, p.hemi]} />
      <World p={p} />
      <People p={p} still={reducedMotion} />
      <Landmarks p={p} active={active} live={liveBoard} onSelect={onSelectStop} onOpen={onOpen} />
      <Rig
        progress={progress}
        control={control}
        p={p}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        onReady={onReady}
        onFreeStop={onFreeStop}
      />
    </Canvas>
  );
}

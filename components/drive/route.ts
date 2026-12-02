import * as THREE from "three";
import { clamp, easeInOut } from "@/lib/utils";
import { ROUTE, stops } from "./stops";

export const LAST = stops.length - 1;

/** Half-widths (from the road's centre line) of the asphalt and the sidewalk's outer edge. */
export const ROAD_HALF = 2.8;
export const WALK_OUTER = 4.6;

/** ROUTE is authored small; this spreads the stops out so each plaza has room. */
const ROUTE_SCALE = 1.5;

export const curve = new THREE.CatmullRomCurve3(
  ROUTE.map(([x, z]) => new THREE.Vector3(x * ROUTE_SCALE, 0, z * ROUTE_SCALE)),
  false,
  "centripetal",
);
export const curveLength = curve.getLength();

/** Where each stop sits along the road (0..1). */
export const stopU = stops.map((_, i) => 0.03 + 0.94 * (i / LAST));

/** Road position (0..1) for a stop position s in [0, LAST]. The ease slows the car down at every stop. */
export function uAt(s: number) {
  const c = clamp(s, 0, LAST);
  const i = Math.min(Math.floor(c), LAST - 1);
  return THREE.MathUtils.lerp(stopU[i], stopU[i + 1], easeInOut(c - i));
}

/** Unit vector pointing sideways from the road at u. Seen from behind the car, +side is screen-left. */
export function sideAt(u: number) {
  const t = curve.getTangentAt(u);
  return new THREE.Vector3(t.z, 0, -t.x).normalize();
}

/** Heading (rotation about Y) that points an object's +Z along the road at u. */
export const headingAt = (u: number) => {
  const t = curve.getTangentAt(u);
  return Math.atan2(t.x, t.z);
};

export const roadPoints = curve.getSpacedPoints(500);

/** How far the billboard leans toward oncoming traffic, so it reads from the approach. */
const BILLBOARD_TURN = Math.PI / 4;

/**
 * Each stop's plaza beside the road: a billboard near the kerb, angled toward the approaching car,
 * with the stop's landmark building standing behind it.
 */
export const plazas = stops.map((stop, i) => {
  const u = stopU[i];
  const road = curve.getPointAt(u);
  const side = sideAt(u).multiplyScalar(stop.side);
  const fwd = curve.getTangentAt(u);
  const at = (d: number) => road.clone().addScaledVector(side, d);

  // Billboard faces back toward the road, turned toward where the car comes from.
  const normal = side.clone().negate().multiplyScalar(Math.cos(BILLBOARD_TURN)).addScaledVector(fwd, -Math.sin(BILLBOARD_TURN)).normalize();
  const landmark = at(20);
  return {
    center: at(13),
    billboard: { pos: at(9.5), normal, rot: Math.atan2(normal.x, normal.z) },
    landmark: { pos: landmark, facing: Math.atan2(road.x - landmark.x, road.z - landmark.z) },
  };
});

/** Radius of the clear plaza around each stop. */
export const PLAZA_RADIUS = 9.5;

/**
 * Inverse of uAt: the stop position s (0..LAST) of the road point nearest (x, z).
 * Used to hand a free-driven car back to the route where it actually is.
 */
export function sFromPoint(x: number, z: number) {
  let best = 0;
  let bestD = Infinity;
  roadPoints.forEach((p, i) => {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  const u = best / (roadPoints.length - 1);
  if (u <= stopU[0]) return 0;
  if (u >= stopU[LAST]) return LAST;
  const i = stopU.findIndex((v, k) => u >= v && u <= stopU[k + 1]);
  const local = (u - stopU[i]) / (stopU[i + 1] - stopU[i]);
  // easeInOut is monotonic, so bisect for the eased fraction that gives `local`
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    if (easeInOut(mid) < local) lo = mid;
    else hi = mid;
  }
  return i + (lo + hi) / 2;
}

/** How far behind (and the height above) the first stop the intro camera starts. */
export const INTRO_EYE = { back: 36, height: 26 };
const introStart = curve.getPointAt(stopU[0]);
const introEye = introStart.clone().addScaledVector(curve.getTangentAt(stopU[0]), -INTRO_EYE.back);

/** Whether (x, z) is near the intro camera's flight path down to the first stop (kept free of buildings). */
export function nearIntroPath(x: number, z: number, pad = 0) {
  const ax = introEye.x;
  const az = introEye.z;
  const dx = introStart.x - ax;
  const dz = introStart.z - az;
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
  return (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2 < (16 + pad) ** 2;
}

/** Squared distance from (x, z) to the nearest road sample. */
export function roadDist2(x: number, z: number) {
  let best = Infinity;
  for (const p of roadPoints) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2);
  return best;
}

/** Whether (x, z) is within `pad` of any stop's plaza or landmark. */
export function nearPlaza(x: number, z: number, pad = 0) {
  return plazas.some(
    (p) =>
      (p.center.x - x) ** 2 + (p.center.z - z) ** 2 < (PLAZA_RADIUS + pad) ** 2 ||
      (p.landmark.pos.x - x) ** 2 + (p.landmark.pos.z - z) ** 2 < (6 + pad) ** 2,
  );
}

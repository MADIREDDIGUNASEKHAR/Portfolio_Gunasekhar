"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "@/lib/utils";
import { fillInstances } from "./instances";
import type { Palette } from "./palette";

/* ───────────── Lots → building parts ───────────── */

/** A building plot: centre, footprint, facing, and whether it fronts the street (else it's skyline). */
export interface Lot {
  x: number;
  z: number;
  sx: number;
  sz: number;
  rot: number;
  street: boolean;
}

type PartKind = "glass" | "stone" | "glassRound" | "metal" | "metalRound";

interface Part {
  kind: PartKind;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rot: number;
  /** 0..1 — picks this building's tint from the palette, so a whole building shares one tone. */
  tone: number;
}

/**
 * Turns each lot into one of a handful of real-city archetypes. Street lots get mid-rises and podiums;
 * lots behind them get the tall glass skyline.
 */
function planParts(lots: Lot[]): Part[] {
  const rand = mulberry32(31);
  const parts: Part[] = [];
  for (const lot of lots) {
    const { x, z, rot } = lot;
    const w = lot.sx;
    const d = lot.sz;
    const tone = rand();
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    // Adds a part offset (ox, oz) from the lot centre in the building's own frame.
    const add = (kind: PartKind, y: number, sx: number, sy: number, sz: number, ox = 0, oz = 0) =>
      parts.push({ kind, x: x + ox * cos + oz * sin, y, z: z - ox * sin + oz * cos, sx, sy, sz, rot, tone });
    const crown = (y: number, cw: number, cd: number, spire: boolean) => {
      add("metal", y, cw, 0.9, cd);
      if (spire) add("metalRound", y + 0.9, 0.22, 5 + rand() * 5, 0.22);
    };

    const roll = rand();
    if (lot.street) {
      if (roll < 0.42) {
        // Classic mid-rise: stone/brick, punched windows, cornice
        const h = 6 + rand() * 10;
        add("stone", 0, w, h, d);
        add("metal", h, w * 1.05, 0.35, d * 1.05);
      } else if (roll < 0.68) {
        // Stone podium with a glass tower rising from it
        const h = 14 + rand() * 12;
        add("stone", 0, w, 4.5, d);
        add("glass", 4.5, w * 0.66, h - 4.5, d * 0.66);
        crown(h, w * 0.58, d * 0.58, false);
      } else if (roll < 0.84) {
        // Short setback block
        const h = 12 + rand() * 10;
        add("stone", 0, w, h * 0.6, d);
        add("stone", h * 0.6, w * 0.78, h * 0.4, d * 0.78);
        add("metal", h, w * 0.8, 0.3, d * 0.8);
      } else {
        // Low glass slab
        const h = 12 + rand() * 12;
        add("glass", 0, w, h, d);
        crown(h, w * 0.9, d * 0.9, false);
      }
      continue;
    }

    const h = 24 + rand() * 38;
    if (roll < 0.3) {
      // Glass curtain-wall slab, spire on the tallest
      add("glass", 0, w, h, d);
      crown(h, w * 0.9, d * 0.9, h > 48);
    } else if (roll < 0.5) {
      // Art-deco setback tower in three tiers
      const kind: PartKind = rand() < 0.5 ? "stone" : "glass";
      add(kind, 0, w, h * 0.5, d);
      add(kind, h * 0.5, w * 0.78, h * 0.3, d * 0.78);
      add(kind, h * 0.8, w * 0.56, h * 0.2, d * 0.56);
      crown(h, w * 0.4, d * 0.4, true);
    } else if (roll < 0.65) {
      // Round glass tower
      const dia = Math.min(w, d);
      add("glassRound", 0, dia, h, dia);
      add("metalRound", h, dia * 1.04, 0.8, dia * 1.04);
    } else if (roll < 0.8) {
      // Offset glass stack
      add("glass", 0, w, h * 0.6, d);
      add("glass", h * 0.6, w * 0.6, h * 0.4, d * 0.65, w * 0.18, -d * 0.1);
      crown(h, w * 0.5, d * 0.55, false);
    } else {
      // Tall podium tower
      add("stone", 0, w, 6, d);
      add("glass", 6, w * 0.7, h - 6, d * 0.7);
      crown(h, w * 0.62, d * 0.62, h > 45);
    }
  }
  return parts;
}

/* ───────────── Procedural facades ───────────── */

/**
 * Standard material whose facade is drawn per-pixel from the part's real size and height, so floors and
 * mullions stay the same size on every building (a stretched texture can't). Glass gets a curtain wall
 * with mullions and sky reflection; stone gets punched windows and ground-floor shopfronts. At night a
 * random set of panes lights up.
 */
function facadeMaterial(kind: "glass" | "stone", p: Palette, round: boolean) {
  const glass = kind === "glass";
  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: glass ? 0.3 : 0.85, metalness: glass ? 0.15 : 0 });
  const uniforms = {
    uBay: { value: glass ? 1.5 : 1.7 },
    uFloor: { value: glass ? 1.15 : 1.25 },
    uRound: { value: round ? 1 : 0 },
    uFrame: { value: new THREE.Color(p.frame) },
    uWindow: { value: new THREE.Color(p.stoneWindow) },
    uSky: { value: new THREE.Color(p.skyReflect) },
    uRoof: { value: new THREE.Color(p.roof) },
    uLit: { value: new THREE.Color(glass ? p.glassLit : p.stoneLit) },
    uNight: { value: p.night ? 1 : 0 },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uRound;
varying vec2 vFacade;
varying float vRoof;
varying float vSeed;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec3 fScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  float fBase = instanceMatrix[3].y;
  // A whole number per building: interpolation can't nudge it, so the per-pane hash below stays stable.
  vSeed = floor(fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(12.9898, 78.233))) * 43758.5453) * 61.0);
#else
  vec3 fScale = vec3(1.0);
  float fBase = 0.0;
  vSeed = 0.0;
#endif
  vec3 fLocal = position * fScale;
  vRoof = step(0.9, abs(normal.y));
  float fU = abs(normal.x) > 0.5 ? fLocal.z : fLocal.x;
  if (uRound > 0.5) fU = atan(normal.z, normal.x) * fScale.x * 0.5;
  vFacade = vec2(fU, fLocal.y + fBase);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uBay;
uniform float uFloor;
uniform vec3 uFrame;
uniform vec3 uWindow;
uniform vec3 uSky;
uniform vec3 uRoof;
uniform vec3 uLit;
uniform float uNight;
varying vec2 vFacade;
varying float vRoof;
varying float vSeed;
float fHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// Inside [lo, hi] with edges softened to one pixel (fw), so pane lines don't shimmer.
float fBand(float x, float lo, float hi, float fw) { return smoothstep(lo - fw, lo + fw, x) * (1.0 - smoothstep(hi - fw, hi + fw, x)); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  float fLit = 0.0;
  {
    vec3 tint = diffuseColor.rgb;
    vec2 cell = vec2(vFacade.x / uBay, vFacade.y / uFloor);
    vec2 f = fract(cell);
    float h = fHash(floor(cell) + floor(vSeed + 0.5) * 7.0);
    // How many panes per pixel: as panes shrink below a few pixels, fade the detail into its average
    // tone (like a texture mipmap) instead of aliasing into noise on distant towers.
    vec2 fw = fwidth(cell);
    float detail = 1.0 - smoothstep(0.18, 0.45, max(fw.x, fw.y));
    vec3 col;
    if (vRoof > 0.5) {
      col = uRoof;
    } else {
${
  glass
    ? `      float frame = 1.0 - fBand(f.x, 0.05, 1.0, fw.x) * fBand(f.y, 0.08, 1.0, fw.y);
      float sky = smoothstep(0.0, 60.0, vFacade.y) * 0.4;
      vec3 pane = mix(tint * (0.8 + 0.28 * h), uSky, sky);
      vec3 avg = mix(mix(tint * 0.94, uSky, sky), uFrame, 0.13);
      col = mix(avg, mix(pane, uFrame, frame), detail);
      fLit = mix(0.25, (1.0 - frame) * step(0.7, h), detail) * 0.85;`
    : `      bool shop = vFacade.y < uFloor * 1.3;
      float win = shop ? fBand(f.x, 0.06, 0.94, fw.x) * fBand(f.y, 0.06, 0.92, fw.y)
                       : fBand(f.x, 0.24, 0.76, fw.x) * fBand(f.y, 0.3, 0.82, fw.y);
      vec3 avg = mix(tint, uWindow, 0.27);
      col = mix(avg, mix(tint * (0.92 + 0.14 * h), uWindow, win), detail);
      fLit = mix(0.2, win * step(0.5, h), detail);`
}
    }
    diffuseColor.rgb = col;
  }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
  totalEmissiveRadiance += uLit * fLit * uNight;`,
      );
  };
  mat.customProgramCacheKey = () => `facade-${kind}-${round}`;
  return mat;
}

/* ───────────── Buildings ───────────── */

const GEOMETRY = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  round: new THREE.CylinderGeometry(0.5, 0.5, 1, 28).translate(0, 0.5, 0),
};

const pick = (list: string[], t: number) => list[Math.min(list.length - 1, Math.floor(t * list.length))];

export function Buildings({ p, lots }: { p: Palette; lots: Lot[] }) {
  const parts = useMemo(() => planParts(lots), [lots]);
  const batches = useMemo(() => {
    const metal = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, metalness: 0.5 });
    const defs: { kind: PartKind; geometry: THREE.BufferGeometry; material: THREE.Material; colors: string[] }[] = [
      { kind: "glass", geometry: GEOMETRY.box, material: facadeMaterial("glass", p, false), colors: p.glass },
      { kind: "stone", geometry: GEOMETRY.box, material: facadeMaterial("stone", p, false), colors: p.stone },
      { kind: "glassRound", geometry: GEOMETRY.round, material: facadeMaterial("glass", p, true), colors: p.glass },
      { kind: "metal", geometry: GEOMETRY.box, material: metal, colors: [p.metal] },
      { kind: "metalRound", geometry: GEOMETRY.round, material: metal, colors: [p.metal] },
    ];
    return defs.map((def) => ({ ...def, items: parts.filter((x) => x.kind === def.kind) }));
  }, [p, parts]);

  return (
    <>
      {batches.map((b) =>
        b.items.length ? (
          <instancedMesh
            key={`${b.kind}-${p.skyTop}`}
            ref={(m) => fillInstances(m, b.items.map((it) => ({ ...it, color: pick(b.colors, it.tone) })))}
            args={[b.geometry, b.material, b.items.length]}
            castShadow
            receiveShadow
          />
        ) : null,
      )}
    </>
  );
}

/** Time of day in the city. Starts from the site theme (light → day, dark → night); the HUD cycles it. */
export type TimeOfDay = "day" | "golden" | "night";

export const TIMES: TimeOfDay[] = ["day", "golden", "night"];
export const TIME_LABEL: Record<TimeOfDay, string> = { day: "Day", golden: "Golden hour", night: "Night" };

export interface Palette {
  night: boolean;
  skyTop: string;
  horizon: string;
  grass: string;
  road: string;
  line: string;
  sidewalk: string;
  /** Curtain-wall glass tints (one per tower). */
  glass: string[];
  /** Stone / brick tones for the classic buildings and podiums. */
  stone: string[];
  /** Glass mullions. */
  frame: string;
  /** Punched windows in stone facades (unlit). */
  stoneWindow: string;
  /** What the glass reflects, strongest on upper floors. */
  skyReflect: string;
  /** Crowns, cornices and spires. */
  metal: string;
  /** Night office lights: cool in glass towers, warm in stone buildings. */
  glassLit: string;
  stoneLit: string;
  roof: string;
  pad: string;
  landmark: string;
  accent: string;
  cabin: string;
  trunk: string;
  leaves: string[];
  lamp: string;
  ambient: number;
  hemi: number;
  hemiSky: string;
  sun: number;
  sunColor: string;
  /** Height of the sun above the car — low at golden hour for long shadows. */
  sunHeight: number;
}

export const PALETTES: Record<TimeOfDay, Palette> = {
  day: {
    night: false,
    skyTop: "#4e9af2",
    horizon: "#dcebf8",
    grass: "#a9cf7f",
    road: "#4a4c53",
    line: "#ffffff",
    sidewalk: "#e9e3d5",
    glass: ["#86b4d4", "#a3c3da", "#6c9cbf", "#97c1c3", "#b0c1d3", "#78a4b6"],
    stone: ["#e7dcc8", "#d6c1a1", "#c7a487", "#efe9df", "#b8876a", "#d9d2c4"],
    frame: "#e4e9ed",
    stoneWindow: "#3e505d",
    skyReflect: "#d4e7f7",
    metal: "#b6bec5",
    glassLit: "#dfeaff",
    stoneLit: "#ffd98a",
    roof: "#9aa1a6",
    pad: "#ece6d8",
    landmark: "#ffffff",
    accent: "#6aa52a",
    cabin: "#f4f1ea",
    trunk: "#8a6a4a",
    leaves: ["#5f9e3a", "#78b347", "#4f8a34", "#8cc152"],
    lamp: "#fff3c4",
    ambient: 0.9,
    hemi: 1.1,
    hemiSky: "#ffffff",
    sun: 2.6,
    sunColor: "#fff2dc",
    sunHeight: 30,
  },
  golden: {
    night: false,
    skyTop: "#5a62c8",
    horizon: "#f7bd8e",
    grass: "#98b65e",
    road: "#4b434a",
    line: "#fff3e6",
    sidewalk: "#e6cdae",
    glass: ["#d3a88d", "#c0a5c0", "#e2b690", "#b59ab6", "#cfb1a1"],
    stone: ["#ecd3b8", "#dcb796", "#c99b7b", "#f0e0cc", "#b97f60"],
    frame: "#f2dccb",
    stoneWindow: "#4b3f4b",
    skyReflect: "#f8c79e",
    metal: "#d1b8a6",
    glassLit: "#ffe7c4",
    stoneLit: "#ffd08a",
    roof: "#a48f86",
    pad: "#ecd5b8",
    landmark: "#fff3e6",
    accent: "#ff8a3d",
    cabin: "#f7eee4",
    trunk: "#7a5236",
    leaves: ["#6f9a3a", "#86a945", "#5c8a35", "#9aae4a"],
    lamp: "#ffd9a0",
    ambient: 0.65,
    hemi: 0.9,
    hemiSky: "#ffd2b0",
    sun: 2.4,
    sunColor: "#ffae6b",
    sunHeight: 9,
  },
  night: {
    night: true,
    skyTop: "#03050a",
    horizon: "#18202f",
    grass: "#111912",
    road: "#24272d",
    line: "#c9cdc4",
    sidewalk: "#2c302c",
    glass: ["#1b2a36", "#15222c", "#223445", "#1d2731"],
    stone: ["#2d2925", "#34302b", "#28241f", "#2b2c2d"],
    frame: "#39424a",
    stoneWindow: "#12171c",
    skyReflect: "#2a3a55",
    metal: "#4a5157",
    glassLit: "#dfeaff",
    stoneLit: "#ffd98a",
    roof: "#16191b",
    pad: "#2a2f2a",
    landmark: "#3a403a",
    accent: "#c5f24a",
    cabin: "#d9dde0",
    trunk: "#3b2f25",
    leaves: ["#1f3a22", "#28462a", "#1a301d"],
    lamp: "#ffd98a",
    ambient: 0.35,
    hemi: 0.5,
    hemiSky: "#6d82b0",
    sun: 0.9,
    sunColor: "#9fb4ff",
    sunHeight: 30,
  },
};

/** Body colour of the car — the brand lime reads well on asphalt at any time of day. */
export const CAR_COLOR = "#c5f24a";

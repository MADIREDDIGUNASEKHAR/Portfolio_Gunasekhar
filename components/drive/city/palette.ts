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
  walls: string[];
  window: string;
  windowLit: string;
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
    walls: ["#f7f1e6", "#ebdcc6", "#dde8f0", "#f3ddd0", "#e2ecdc", "#ffffff", "#efe6f2"],
    window: "#7fa4bf",
    windowLit: "#7fa4bf",
    roof: "#b8b0a3",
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
    walls: ["#f4dcc4", "#eac6a8", "#dcc7da", "#f1d2b2", "#e4d3b8", "#f8e6d4"],
    window: "#8f86ad",
    windowLit: "#8f86ad",
    roof: "#a98f80",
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
    walls: ["#22262b", "#1d2124", "#272522", "#20252a", "#252a26"],
    window: "#2a3038",
    windowLit: "#ffd98a",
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

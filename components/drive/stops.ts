export type LandmarkKind =
  | "hq"
  | "about"
  | "depot"
  | "office"
  | "studio"
  | "geofence"
  | "hotel"
  | "agent"
  | "trading"
  | "skills"
  | "principles"
  | "contact";

export interface Stop {
  id: string;
  label: string;
  kind: LandmarkKind;
  /** Element id for this stop's scroll anchor — matches the classic section ids so the navbar works unchanged. */
  anchor?: string;
  /** Project slug for project stops. */
  project?: string;
  /** Experience entry id (data/experience.ts) for role stops. */
  experience?: string;
  /** Which side of the road the landmark stands on. */
  side: 1 | -1;
  /** The stop's own colour: overhead sign, billboard, landmark accent and ring. */
  color: string;
}

export const stops: Stop[] = [
  { id: "start", label: "Start", kind: "hq", anchor: "home", side: 1, color: "#7cc41f" },
  { id: "about", label: "About", kind: "about", anchor: "about", side: -1, color: "#3d7bf0" },
  { id: "exp-hala", label: "Hala Mobility", kind: "depot", anchor: "experience", experience: "hala", side: 1, color: "#f26b2e" },
  { id: "exp-tcs", label: "TCS", kind: "office", experience: "tcs", side: -1, color: "#0e7490" },
  { id: "exp-tradiohub", label: "TradioHub · Intern", kind: "studio", experience: "tradiohub", side: 1, color: "#b45309" },
  { id: "geofencing", label: "Geofencing", kind: "geofence", anchor: "projects", project: "geofencing-realtime-alert-system", side: -1, color: "#119c8b" },
  { id: "orchestrator", label: "Hotel Orchestrator", kind: "hotel", project: "hotel-offer-orchestrator", side: 1, color: "#7c4ddb" },
  { id: "resume-agent", label: "Resume Agent", kind: "agent", project: "ai-resume-tailoring-agent", side: -1, color: "#d9408f" },
  { id: "tradiohub", label: "TradioHub", kind: "trading", project: "tradiohub", side: 1, color: "#e09400" },
  { id: "skills", label: "Skills", kind: "skills", anchor: "skills", side: -1, color: "#2f6fd6" },
  { id: "principles", label: "Principles", kind: "principles", anchor: "philosophy", side: 1, color: "#1f9d63" },
  { id: "contact", label: "Contact", kind: "contact", anchor: "contact", side: -1, color: "#e0483a" },
];

/** Road control points on the ground plane (x, z). The car drives them in order. */
export const ROUTE: [number, number][] = [
  [0, 0],
  [14, -6],
  [26, -2],
  [34, -14],
  [26, -28],
  [10, -30],
  [-2, -42],
  [6, -56],
  [22, -60],
  [34, -72],
  [26, -88],
  [8, -92],
  [-6, -104],
  [-14, -120],
  [0, -134],
  [18, -138],
];

/** Scroll distance per stop, in viewport heights. */
export const VH_PER_STOP = 1.3;

/** Scroll distance of the opening fly-in, from the aerial title shot down to the car, in viewport heights. */
export const INTRO_VH = 1.2;

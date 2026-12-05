/** Mutable state shared between the DOM layer (keys, drag) and the 3D scene, read every frame. */
export interface DriveControl {
  /** "rail": the car follows the road at the scroll position. "free": the visitor drives it with WASD / arrows. */
  mode: "rail" | "free";
  keys: { up: boolean; down: boolean; left: boolean; right: boolean };
  /** Drag-to-look offsets in radians; they ease back to 0 when not dragging. */
  look: { yaw: number; pitch: number; dragging: boolean };
  /** Car position on the ground, written by the scene every frame. */
  car: { x: number; z: number };
  /** Car speed, 0 (parked) to 1 (cruising), written by the scene every frame — drives the engine sound. */
  speed: number;
}

export const createControl = (): DriveControl => ({
  mode: "rail",
  keys: { up: false, down: false, left: false, right: false },
  look: { yaw: 0, pitch: 0, dragging: false },
  car: { x: 0, z: 0 },
  speed: 0,
});

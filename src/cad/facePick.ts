import { faceFrame } from "./shell";
import type { AABB, Cutout, FaceAxis, Vec3 } from "./types";

export type FacePick = Omit<Cutout, "id">;

/** Pick only flat exterior surfaces. UVs use the nominal body, even on reinforced walls. */
export function pickFace(point: Vec3, normal: Vec3, body: AABB, wall: AABB, shape: Cutout["shape"]): FacePick | null {
  const axis = normal.findIndex(n => Math.abs(n) > 0.99999);
  if (axis < 0) return null;
  const face = (normal[axis] > 0 ? "+" : "-") + "xyz"[axis] as FaceAxis;
  const { uAxis, vAxis, uMin, vMin, uSize, vSize } = faceFrame(face, body);
  if (Math.abs(point[axis] - faceFrame(face, wall).plane) > 0.01) return null;
  const u = Number((point[uAxis] - uMin).toFixed(2));
  const v = Number((point[vAxis] - vMin).toFixed(2));
  // Shrink new openings near edges without shifting the clicked center.
  const width = Math.min(9, 2 * Math.min(u, uSize - u));
  const height = Math.min(shape === "rect" ? 4 : 6, 2 * Math.min(v, vSize - v));
  if (Math.min(width, height) < 0.5) return null;
  const diameter = Math.min(width, height);
  return { face, u, v, shape, w: shape === "rect" ? width : diameter, h: shape === "rect" ? height : diameter };
}

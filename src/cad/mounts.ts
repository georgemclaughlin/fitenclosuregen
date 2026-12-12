import { aabbCenter, aabbSize, transformedAabb } from "./bbox";
import type { AABB, MountPattern, Vec3 } from "./types";

export function defaultMounts(box: AABB): MountPattern {
  const [x, y] = aabbSize(box);
  return {
    pitchX: Math.max(6, x - 8), pitchY: Math.max(6, y - 8),
    offsetX: 0, offsetY: 0, height: 5, diameter: 5.5, bore: 2.5, through: false,
  };
}

export function mountError(m: MountPattern, box: AABB, rotation: Vec3) {
  if (rotation[0] % 180 || rotation[1] % 180) return "Lay the board flat before adding posts.";
  const [x, y] = aabbSize(box);
  if (m.bore >= m.diameter) return "Hole diameter must be smaller than post diameter.";
  if (Math.min(m.pitchX, m.pitchY) <= m.diameter) return "Increase hole spacing to separate the posts.";
  if (m.pitchX + 2 * Math.abs(m.offsetX) + m.diameter > x + 1e-6 ||
      m.pitchY + 2 * Math.abs(m.offsetY) + m.diameter > y + 1e-6)
    return "Posts extend beyond the board. Reduce spacing, offset or diameter.";
  return null;
}

export function mountCenters(m: MountPattern, box: AABB, rotation: Vec3, position: Vec3) {
  const [x, y, z] = aabbCenter(box);
  const centers: Vec3[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const point: Vec3 = [x + m.offsetX + sx * m.pitchX / 2, y + m.offsetY + sy * m.pitchY / 2, z];
      centers.push(transformedAabb({ min: point, max: point }, rotation, position).min);
    }
  }
  return centers;
}

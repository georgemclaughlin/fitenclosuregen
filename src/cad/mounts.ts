import { aabbCenter, aabbSize, transformedAabb } from "./bbox";
import type { AABB, MountPattern, Vec3 } from "./types";

export function defaultMounts(box: AABB): MountPattern {
  const [x, y] = aabbSize(box);
  return {
    pitchX: Math.max(6, x - 8), pitchY: Math.max(6, y - 8),
    offsetX: 0, offsetY: 0, height: 5, diameter: 5.5, bore: 2.5, through: false,
  };
}

export function postOffsets(m: MountPattern): [number,number][] {
  return m.posts ?? [-1,1].flatMap(x => [-1,1].map(y =>
    [m.offsetX + x*m.pitchX/2, m.offsetY + y*m.pitchY/2] as [number,number]));
}

export function mountError(m: MountPattern, box: AABB, rotation: Vec3) {
  if (rotation[0] % 180 || rotation[1] % 180) return "Lay the board flat before adding posts.";
  const [x, y] = aabbSize(box);
  if (m.bore >= m.diameter) return "Hole diameter must be smaller than post diameter.";
  const posts = postOffsets(m);
  if (!posts.length || posts.length > 32) return "Choose between 1 and 32 posts.";
  for (const [i,[u,v]] of posts.entries()) {
    if (posts.slice(0,i).some(([a,b]) => Math.hypot(u-a, v-b) <= m.diameter))
      return "Increase hole spacing to separate the posts.";
    if (2*Math.abs(u)+m.diameter > x+1e-6 || 2*Math.abs(v)+m.diameter > y+1e-6)
      return "Posts extend beyond the board. Reduce spacing, offset or diameter.";
  }
  return null;
}

export function mountCenters(m: MountPattern, box: AABB, rotation: Vec3, position: Vec3) {
  const [x, y, z] = aabbCenter(box);
  return postOffsets(m).map(([u,v]) => {
    const point: Vec3 = [x+u, y+v, z];
    return transformedAabb({ min: point, max: point }, rotation, position).min;
  });
}

import type { AABB, LidScrews } from "./types";

export const defaultScrews: LidScrews = {
  sides: "y", diameter: 9, pilot: 2.5, clearance: 3.4, depth: 4,
};

export function baseHole(s: LidScrews) {
  return s.insert ?? { diameter: s.pilot, depth: s.depth };
}

/** Vertical bosses overlap the outer wall but keep both bores outside it. */
export function screwCenters(s: LidScrews, shell: AABB, splitZ: number) {
  const radius = s.diameter / 2;
  const overlap = 1.2;
  const axis = s.sides === "x" ? 0 : 1;
  const across = axis === 0 ? 1 : 0;
  const hole = baseHole(s);
  if (!s.insert && s.pilot > s.clearance) throw new Error("Base pilot must fit within the lid hole.");
  if (s.recess && s.recess.diameter <= s.clearance)
    throw new Error("Head recess must be wider than the lid hole.");
  const largest = Math.max(hole.diameter, s.clearance, s.recess?.diameter ?? 0);
  const minimum = largest + 2 * overlap + 0.4;
  if (s.diameter < minimum - 1e-6)
    throw new Error(`Increase boss diameter to at least ${Number(minimum.toFixed(5))} mm to fit the holes.`);
  if (splitZ - shell.min[2] < hole.depth + 0.8 - 1e-6)
    throw new Error(`Reduce ${s.insert ? "insert" : "pilot"} depth to leave at least 0.8 mm below the hole.`);
  if (s.recess && shell.max[2] - splitZ < s.recess.depth + 0.8 - 1e-6)
    throw new Error("Reduce head recess depth to leave at least 0.8 mm under the screw head.");
  if (shell.max[across] - shell.min[across] < 2 * s.diameter + 3)
    throw new Error("Screw bosses are too close. Switch sides or reduce their diameter.");
  const centers: [number, number][] = [];
  for (const side of [-1, 1]) {
    for (const corner of [-1, 1]) {
      const point: [number, number] = [0, 0];
      point[axis] = side > 0 ? shell.max[axis] + radius - overlap : shell.min[axis] - radius + overlap;
      point[across] = corner > 0 ? shell.max[across] - radius - 1.2 : shell.min[across] + radius + 1.2;
      centers.push(point);
    }
  }
  return centers;
}

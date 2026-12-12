import { transformedBounds } from "./bbox";
import { faceFrame } from "./shell";
import type { AABB, Cutout, FaceAxis, Item } from "./types";

export function importedSolids(items: Item[]) {
  return items.flatMap(item => {
    if (item.kind !== "import") return [];
    const parts = item.mesh.parts.length ? item.mesh.parts : [item.mesh];
    return parts.flatMap((part, index) => part.positions.length ? [{
      key: `${item.id}:${index}`,
      label: parts.length > 1 ? `${item.name} · solid ${index + 1}` : item.name,
      bounds: transformedBounds(part.positions, item.rotation, item.position),
    }] : []);
  });
}

export function projectSolids(solids: ReturnType<typeof importedSolids>, face: FaceAxis, body: AABB, wall: AABB) {
  const { uAxis, vAxis, nAxis, outward, uMin, vMin } = faceFrame(face, body);
  const { plane } = faceFrame(face, wall);
  return solids.map(({ key, label, bounds: { min, max } }) => ({
    key, label,
    u: (min[uAxis] + max[uAxis]) / 2 - uMin,
    v: (min[vAxis] + max[vAxis]) / 2 - vMin,
    w: max[uAxis] - min[uAxis],
    h: max[vAxis] - min[vAxis],
    depth: outward * (plane - (outward > 0 ? max : min)[nAxis]),
  })).filter(p => p.w > 0 && p.h > 0).sort((a, b) => a.depth - b.depth);
}

export function fitSolid(c: Cutout, solid: ReturnType<typeof projectSolids>[number], gap: number): Cutout {
  return { ...c, shape: "rect", u: solid.u, v: solid.v, w: solid.w + 2 * gap, h: solid.h + 2 * gap };
}

import { transformedBounds } from "./bbox";
import { faceFrame } from "./shell";
import type { AABB, Cutout, FaceAxis, Item, ItemRequest } from "./types";

export function importedSolids(items: Item[]) {
  return items.flatMap(item => {
    if (item.kind !== "import") return [];
    const parts = item.mesh.parts.length ? item.mesh.parts : [item.mesh];
    return parts.flatMap((part, index) => part.positions.length ? [{
      key: `${item.id}:${index}`, itemId: item.id, solid: index,
      label: parts.length > 1 ? `${item.name} · solid ${index + 1}` : item.name,
      bounds: transformedBounds(part.positions, item.rotation, item.position),
    }] : []);
  });
}

export function projectSolids(solids: ReturnType<typeof importedSolids>, face: FaceAxis, body: AABB, wall: AABB) {
  const { uAxis, vAxis, nAxis, outward, uMin, vMin } = faceFrame(face, body);
  const { plane } = faceFrame(face, wall);
  return solids.map(({ key, label, itemId, solid, bounds: { min, max } }) => ({
    key, label, itemId, solid,
    u: (min[uAxis] + max[uAxis]) / 2 - uMin,
    v: (min[vAxis] + max[vAxis]) / 2 - vMin,
    w: max[uAxis] - min[uAxis],
    h: max[vAxis] - min[vAxis],
    depth: outward * (plane - (outward > 0 ? max : min)[nAxis]),
  })).filter(p => p.w > 0 && p.h > 0).sort((a, b) => a.depth - b.depth);
}

export function fitSolid(c: Cutout, solid: Pick<Cutout, "u" | "v" | "w" | "h">, gap: number): Cutout {
  return { ...c, radius: undefined, link: undefined, shape: "rect", u: solid.u, v: solid.v, w: solid.w + 2 * gap, h: solid.h + 2 * gap };
}

export function linkedOpening(c: Cutout, items: ItemRequest[], body: AABB): Cutout {
  const link = c.link;
  if (!link) return c;
  const item = items.find(it => it.id === link.itemId);
  const mesh = item?.parts?.[link.solid];
  if (!item || !mesh?.positions.length) throw new Error("Linked connector unavailable. Unlink its opening.");
  const { min, max } = transformedBounds(mesh.positions, item.rotation, item.position);
  const { uAxis: u, vAxis: v, uMin, vMin } = faceFrame(c.face, body);
  const w = max[u] - min[u], h = max[v] - min[v];
  if (w <= 0 || h <= 0) throw new Error("Linked connector has no area on this face. Unlink or rotate it.");
  return { ...c, shape: "rect", u: (min[u]+max[u])/2 - uMin, v: (min[v]+max[v])/2 - vMin,
    w: w + 2*link.gap, h: h + 2*link.gap };
}

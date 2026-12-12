import { aabbSize, translateAabb, unionAabbs } from "./bbox";
import { itemWorldAabb } from "./layout";
import type { AABB, Item, Vec3 } from "./types";

export function explodedLayout(base: AABB, lid: AABB, items: Item[], spacing: number) {
  const parts = unionAabbs(items.map(itemWorldAabb));
  const gap = Math.max(4, Math.max(...aabbSize(base)) * 0.25) * spacing;
  const lift = base.max[2] + gap - parts.min[2];
  const lidLift = parts.max[2] + lift + gap - lid.min[2];
  return {
    lift, lidLift,
    bounds: unionAabbs([base, translateAabb(parts, [0,0,lift]), translateAabb(lid, [0,0,lidLift])]),
  };
}

export function measurement(a: Vec3, b: Vec3) {
  const delta: Vec3 = [b[0]-a[0], b[1]-a[1], b[2]-a[2]];
  return { delta, distance: Math.hypot(...delta) };
}

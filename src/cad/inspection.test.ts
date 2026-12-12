import { expect, it } from "vitest";
import { explodedLayout, measurement } from "./inspection";
import type { AABB, Item } from "./types";

it("separates all three layers while preserving the relative part positions and source bounds", () => {
  const base: AABB = { min: [-20,-10,10], max: [20,10,25] };
  const lid: AABB = { min: [-20,-10,22], max: [20,10,28] };
  const item: Item = {
    kind: "primitive", id: "sensor", name: "Sensor", primitive: { kind: "box", size: [4,6,10] },
    position: [0,0,17], rotation: [0,0,0],
  };
  const other: Item = { ...item, id: "two", position: [16,0,18] };
  const { lift, lidLift, bounds } = explodedLayout(base,lid,[item,other],1);
  expect(12 + lift - base.max[2]).toBe(10);
  expect(lid.min[2] + lidLift - (23 + lift)).toBe(10);
  expect(bounds).toEqual({ min: [-20,-10,10], max: [20,10,62] });
  expect(item.position).toEqual([0,0,17]);
  expect(lid.max[2]).toBe(28);
});

it("reports the distance and signed displacement in model space", () => {
  expect(measurement([7,8,9], [4,12,-3])).toEqual({ delta: [-3,4,-12], distance: 13 });
});

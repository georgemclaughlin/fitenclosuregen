import { expect, it } from "vitest";
import { pickFace } from "./facePick";
import type { AABB, Vec3 } from "./types";

const body: AABB = { min: [-10, -20, -5], max: [10, 20, 5] };
const wall: AABB = { min: [-12, -22, -5], max: [12, 22, 5] };
it("uses the same UV origin on opposing faces despite reinforcement", () => {
  for (const sign of [-1, 1]) {
    const points: [Vec3, Vec3, number, number][] = [
      [[12 * sign, 4, 1], [sign, 0, 0], 24, 6],
      [[2, 22 * sign, 1], [0, sign, 0], 12, 6],
      [[2, 4, 5 * sign], [0, 0, sign], 12, 24],
    ];
    points.forEach(([p, n, u, v], axis) => {
      expect(pickFace(p, n, body, wall, "rect")).toMatchObject({
        face: (sign > 0 ? "+" : "-") + "xyz"[axis], u, v, w: 9, h: 4,
      });
    });
  }
});

it("excludes inside walls and fillets and keeps circles within the face", () => {
  expect(pickFace([7, 0, 0], [1, 0, 0], body, wall, "rect")).toBeNull();
  expect(pickFace([12, 20, 0], [0.6, 0.8, 0], body, wall, "rect")).toBeNull();
  expect(pickFace([8, 0, 5], [0, 0, 1], body, wall, "circle")).toMatchObject({ w: 4, h: 4 });
});

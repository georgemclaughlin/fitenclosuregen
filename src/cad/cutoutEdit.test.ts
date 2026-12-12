import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { ventGrid, dragCutout, faceView, openingSize, cutoutWarning } from "./cutoutEdit";
import { fitSolid, importedSolids, projectSolids } from "./connectorFit";
import type { Cutout, GenerateResult, Item, MeshData } from "./types";

const c: Cutout = { id: "port", face: "+x", u: 8, v: 5, w: 6, h: 4, shape: "rect" };
const empty: MeshData = { positions: new Float32Array(), indices: new Uint32Array() };
const result: GenerateResult = {
  base: empty, lid: empty,
  outer: { min: [-30, -25, -5], max: [30, 25, 15] },
  bodyOuter: { min: [-20, -20, -5], max: [20, 20, 15] },
  seam: { bottom: 8, top: 11 },
};
const span = { uSize: 16, vSize: 10 };

describe("cutout handles", () => {
  it.each(["+x", "-x", "+y", "-y", "+z", "-z"] as const)("projects %s with correct handedness and center", face => {
    const f = faceView(face, result, 800, 640);
    const right = new Vector3().setComponent(f.uAxis, f.sign);
    const up = new Vector3().setComponent(f.vAxis, 1);
    expect(right.cross(up).getComponent(f.nAxis)).toBe(f.outward);
    expect(f.x(f.uSize / 2)).toBeCloseTo(400);
    expect(f.y(f.vSize / 2)).toBeCloseTo(320);
    expect(f.y(0) - f.y(1)).toBeCloseTo(f.scale);
  });
  it("keeps a non-grid origin, snaps deltas and stops at the face boundary", () => {
    expect(dragCutout({ ...c, u: 8.12 }, "move", 0.36, -0.1, 0.5, span)).toMatchObject({ u: 8.62, v: 5 });
    expect(dragCutout(c, "move", 20, -20, 0.1, span)).toMatchObject({ u: 13, v: 2 });
    expect(dragCutout(c, "width", 2, 8, 1, span)).toMatchObject({ u: 8, w: 10, h: 4 });
    expect(dragCutout(c, "height", 20, -20, 0.5, span).h).toBe(0.1);
  });
  it("preserves the smaller legacy circle diameter, then resizes both axes", () => {
    const circle = { ...c, shape: "circle" as const };
    expect(openingSize(circle)).toEqual({ w: 4, h: 4 });
    expect(dragCutout(circle, "diameter", 20, 0, 1, span)).toMatchObject({ w: 10, h: 10 });
  });
  it("distinguishes the joint height from the lid, floor and out-of-bounds openings", () => {
    expect(cutoutWarning(c, result)).toBeNull();
    expect(cutoutWarning({ ...c, v: 12 }, result)).toMatch(/joint/);
    expect(cutoutWarning({ ...c, face: "+z", v: 12 }, result)).toBeNull();
    expect(cutoutWarning({ ...c, u: 0 }, result)).toMatch(/beyond/);
  });
});

it("fits the actual rotated vertices of an imported solid and orders them by wall distance", () => {
  const triangle = { positions: new Float32Array([0,0,0, 2,0,2, 0,2,5]), indices: new Uint32Array([0,1,2]) };
  const item: Item = {
    id: "plug", kind: "import", name: "USB", position: [8, 2, 1], rotation: [0, 0, 45], meshVersion: 0,
    mesh: { ...triangle, parts: [triangle], aabb: { min: [0,0,0], max: [2,2,5] } },
  };
  const solids = importedSolids([{ ...item, id: "other", position: [-5, 0, 1] }, item]);
  const projected = projectSolids(solids, "+x", result.bodyOuter!, result.outer);
  expect(projected[0].key).toBe("plug:0");
  expect(projected[0].w).toBeCloseTo(Math.SQRT2);
  expect(projected[0].u).toBeCloseTo(22 + Math.SQRT1_2);
  expect(projected[0].depth).toBeCloseTo(22 - Math.SQRT2);
  expect(fitSolid(c, projected[0], 0.4)).toMatchObject({ v: 8.5, h: 5.8, shape: "rect" });
  expect(projectSolids(solids, "-x", result.bodyOuter!, result.outer)[0].key).toBe("other:0");
});

it("centers grids including even rows and limits expansion", () => {
  const cells = ventGrid({ ...c, radius: 1 }, 2, 3, 2);
  expect(cells.map(p => [p.u, p.v])).toEqual([[0,2],[8,2],[16,2],[0,8],[8,8],[16,8]]);
  expect(cells.every(p => p.radius === 1)).toBe(true);
  expect(ventGrid(c, 4, 17, 1)).toEqual([]);
  expect(ventGrid(c, 1.5, 2, 2)).toEqual([]);
  expect(ventGrid(c, 4, 2, 0)).toEqual([]);
});

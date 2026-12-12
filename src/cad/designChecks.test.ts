import { expect, it } from "vitest";
import { openingGap, thicknessWarnings } from "./designChecks";
import { buildEnclosureGeometry } from "./shell";
import { defaultParams, type Cutout } from "./types";

const circle: Cutout = { id: "a", face: "+z", shape: "circle", u: 10, v: 10, w: 6, h: 4 };
const box: Cutout = { ...circle, id: "b", shape: "rect" };
const geometry = (params = defaultParams) => buildEnclosureGeometry({ min: [0,0,0], max: [50,30,12] }, params);
const geom = geometry();

it("uses true circle and corner distances even where bounding boxes overlap", () => {
  expect(openingGap(circle, { ...circle, u: 13.8, v: 13.8 })).toBeGreaterThan(1.2);
  expect(openingGap(box, { ...circle, u: 16, v: 16 })).toBeCloseTo(3);
  expect(openingGap(box, { ...box, u: 19, v: 18 })).toBeCloseTo(5);
  expect(openingGap(circle, box)).toBeLessThan(0);
});

it("checks spacing only on the same face and separates thin material from overlap", () => {
  const check = (other: Cutout) => thicknessWarnings({ items: [], params: defaultParams, cutouts: [circle, other] }, geom);
  expect(check({ ...box, face: "-z" })).toEqual([]);
  expect(check({ ...box, u: 16.2 })).toEqual([]);
  expect(check({ ...box, u: 15.5 })[0].message).toContain("0.5 mm of material");
  expect(check(box)[0].message).toContain("touch or overlap");
});

it("reports thin floors, roofs, and material at a reinforced face edge", () => {
  const params = { ...defaultParams, wall: 1, floor: 0.9 };
  const cutouts = [{ ...box, face: "+y" as const, v: 2.7 }];
  const warnings = thicknessWarnings({ items: [], params, cutouts }, geometry(params));
  expect(warnings.map(w => w.message.split(" has")[0])).toEqual(["Base floor", "Lid above joint", "Cutout 1 edge on +y"]);
});

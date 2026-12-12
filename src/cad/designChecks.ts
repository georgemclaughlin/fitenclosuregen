import { openingSize } from "./cutoutEdit";
import { faceFrame, type EnclosureGeometry } from "./shell";
import type { Cutout, DesignCheck, GenerateRequest } from "./types";

// Advisory threshold for three 0.4 mm lines. Dimensions are in mm.
const threshold = 1.2;

function footprint(c: Cutout) {
  const { w, h } = openingSize(c);
  const r = c.shape === "circle" ? w / 2 : 0;
  return { x: w / 2 - r, y: h / 2 - r, r };
}

// Treat circles as points expanded by a radius and rectangles as boxes.
export function openingGap(a: Cutout, b: Cutout) {
  const p = footprint(a), q = footprint(b);
  const dx = Math.abs(a.u - b.u) - p.x - q.x;
  const dy = Math.abs(a.v - b.v) - p.y - q.y;
  return Math.hypot(Math.max(0, dx), Math.max(0, dy)) + Math.min(0, Math.max(dx, dy)) - p.r - q.r;
}

export function thicknessWarnings({ items, params, cutouts }: GenerateRequest, geom: EnclosureGeometry) {
  const warnings: DesignCheck[] = [];
  function check(label: string, mm: number, target: DesignCheck["target"]) {
    if (mm >= -1e-6 && mm < threshold - 1e-6)
      warnings.push({ target, message: `${label} has ${Number(Math.max(0, mm).toFixed(3))} mm of material. Aim for ${threshold} mm or more.` });
  }
  check("Base floor", params.floor, { kind: "floor" });
  check("Lid above joint", geom.outer.max[2] - geom.grooveZMax, { kind: "roof" });
  items.forEach(({ mounts }, i) => {
    if (mounts) check(`Part ${i + 1} post wall`, (mounts.diameter - mounts.bore) / 2, { kind: "posts", id: items[i].id });
  });
  const screws = params.screws;
  if (screws) {
    check("Base under screw hole", geom.splitZ - geom.outer.min[2] - (screws.insert?.depth ?? screws.depth), { kind: "baseBosses" });
    if (screws.recess) {
      check("Lid under screw head", geom.outer.max[2] - geom.splitZ - screws.recess.depth, { kind: "lidBosses" });
      check("Screw head seating ledge", (screws.recess.diameter - screws.clearance) / 2, { kind: "lidBosses" });
    }
  }
  cutouts.forEach((c, i) => {
    const f = faceFrame(c.face, geom.outer);
    const wall = faceFrame(c.face, geom.interfaceOuter);
    const { w, h } = openingSize(c);
    const u = c.u + f.uMin - wall.uMin, v = c.v + f.vMin - wall.vMin;
    check(`Cutout ${i+1} edge on ${c.face}`, Math.min(u-w/2, wall.uSize-u-w/2, v-h/2, wall.vSize-v-h/2),
      { kind: "openings", ids: [c.id] });
    for (let j = 0; j < i; j++) {
      if (cutouts[j].face !== c.face) continue;
      const target = { kind: "openings" as const, ids: [cutouts[j].id, c.id] };
      const gap = openingGap(c, cutouts[j]);
      if (gap <= 1e-6) warnings.push({ target, message: `Cutouts ${j+1} and ${i+1} touch or overlap on ${c.face}.` });
      else check(`Web between cutouts ${j+1} and ${i+1}`, gap, target);
    }
  });
  return warnings;
}

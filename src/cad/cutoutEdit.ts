import { faceFrame } from "./shell";
import type { Cutout, FaceAxis, GenerateResult } from "./types";

export type CutoutHandle = "move" | "width" | "height" | "diameter";

export function cornerRadius(c: Cutout) {
  return Math.min(c.w / 2, c.h / 2, c.shape === "circle" ? Infinity : c.radius ?? 0);
}

/** Keep a uniform web between openings, centered on the source opening. */
export function ventGrid(c: Cutout, rows: number, cols: number, gap: number) {
  if (![rows, cols].every(n => Number.isInteger(n) && n >= 1) || rows * cols > 64 ||
      !Number.isFinite(gap) || gap <= 0 || c.link) return [];
  const { w, h } = openingSize(c);
  return Array.from({ length: rows * cols }, (_, i) => ({
    ...c,
    u: c.u + (i % cols - (cols - 1)/2) * (w + gap),
    v: c.v + (Math.floor(i / cols) - (rows - 1)/2) * (h + gap),
  }));
}

export function openingSize(c: Cutout) {
  const d = Math.min(c.w, c.h);
  return c.shape === "circle" ? { w: d, h: d } : { w: c.w, h: c.h };
}

/** Both the ortho camera and its HTML controls use this projection. V points
 * up. Viewed from the exterior, U points left on three of the six faces. */
export function faceView(face: FaceAxis, result: GenerateResult, width: number, height: number) {
  const frame = faceFrame(face, result.bodyOuter ?? result.outer);
  const exterior = faceFrame(face, result.outer);
  const sign = frame.nAxis === 1 ? -frame.outward : frame.outward;
  const scale = Math.max(0.001, Math.min(
    Math.max(1, width - 84) / exterior.uSize,
    Math.max(1, height - 160) / exterior.vSize,
  ));
  const x = (u: number) => width / 2 + sign * scale * (frame.uMin + u - exterior.uMin - exterior.uSize / 2);
  const y = (v: number) => height / 2 - scale * (frame.vMin + v - exterior.vMin - exterior.vSize / 2);
  return { ...frame, sign, scale, x, y };
}

type FaceSize = { uSize: number; vSize: number };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

/** Drag deltas are in local mm. Keep the center fixed when sizing a hole. */
export function dragCutout(c: Cutout, handle: CutoutHandle, du: number, dv: number, step: number, face: FaceSize): Cutout {
  const { w, h } = openingSize(c);
  const snap = (n: number) => Number((Math.round(n / step) * step).toFixed(4));
  const limit = (n: number, size: number, span: number) =>
    size >= span ? span / 2 : clamp(n, size / 2, span - size / 2);
  if (handle === "move") {
    return {
      ...c,
      u: limit(Number((c.u + snap(du)).toFixed(6)), w, face.uSize),
      v: limit(Number((c.v + snap(dv)).toFixed(6)), h, face.vSize),
    };
  }
  const maxW = 2 * Math.min(c.u, face.uSize - c.u);
  const maxH = 2 * Math.min(c.v, face.vSize - c.v);
  const resize = (size: number, delta: number, max: number) =>
    max < 0.1 ? size : clamp(Number((size + snap(2 * delta)).toFixed(6)), 0.1, max);
  if (handle === "width") return { ...c, w: resize(w, du, maxW) };
  if (handle === "height") return { ...c, h: resize(h, dv, maxH) };
  const d = resize(w, du, Math.min(maxW, maxH));
  return { ...c, w: d, h: d };
}

export function outsideFace(c: Cutout, f: FaceSize) {
  const { w, h } = openingSize(c);
  return c.u - w/2 < -1e-6 || c.v - h/2 < -1e-6 ||
    c.u + w/2 > f.uSize + 1e-6 || c.v + h/2 > f.vSize + 1e-6;
}

export function cutoutWarning(c: Cutout, result: GenerateResult) {
  const f = faceFrame(c.face, result.bodyOuter ?? result.outer);
  const { h } = openingSize(c);
  if (outsideFace(c, f)) return `extends beyond the ${c.face} face`;
  if (f.vAxis === 2 && result.seam) {
    const bottom = f.vMin + c.v - h / 2;
    const top = bottom + h;
    if (bottom < result.seam.top && top > result.seam.bottom)
      return "intersects the lid joint height. Check the seam before printing";
  }
  return null;
}

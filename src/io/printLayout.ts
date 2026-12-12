import { aabbSize, computeAabb } from "../cad/bbox";
import type { AABB, MeshData, Vec3 } from "../cad/types";

export interface PrintLayout {
  base: MeshData;
  lid: MeshData;
  bounds: AABB;
  axis: 0 | 1;
}

function orient(mesh: MeshData, offset: Vec3, flip: boolean): MeshData {
  const { min, max } = computeAabb(mesh.positions);
  const positions = new Float32Array(mesh.positions.length);
  // Rotate the lid 180° around X. Flipping both Y and Z preserves winding.
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = mesh.positions[i] - min[0] + offset[0];
    for (const axis of [1, 2]) {
      const value = mesh.positions[i + axis];
      positions[i + axis] = (flip ? max[axis] - value : value - min[axis]) + offset[axis];
    }
  }
  return { positions, indices: mesh.indices };
}

export function standaloneLid(mesh: MeshData): MeshData {
  const { min } = computeAabb(mesh.positions);
  return orient(mesh, [min[0], min[1], 0], true);
}

export function printLayout(base: MeshData, lid: MeshData, axis: 0 | 1 = 0, gap = 5): PrintLayout {
  const a = aabbSize(computeAabb(base.positions));
  const b = aabbSize(computeAabb(lid.positions));
  const offset: Vec3 = [0, 0, 0];
  offset[axis] = a[axis] + gap;
  const max: Vec3 = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
  max[axis] = offset[axis] + b[axis];
  return {
    axis,
    base: orient(base, [0, 0, 0], false),
    lid: orient(lid, offset, true),
    bounds: { min: [0, 0, 0], max },
  };
}

export function combineLayout({ base, lid }: PrintLayout): MeshData {
  const positions = new Float32Array(base.positions.length + lid.positions.length);
  positions.set(base.positions);
  positions.set(lid.positions, base.positions.length);
  const indices = new Uint32Array(base.indices.length + lid.indices.length);
  indices.set(base.indices);
  const offset = base.positions.length / 3;
  for (let i = 0; i < lid.indices.length; i++) indices[base.indices.length + i] = lid.indices[i] + offset;
  return { positions, indices };
}

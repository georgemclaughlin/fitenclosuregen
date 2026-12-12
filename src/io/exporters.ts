import { computeAabb } from "../cad/bbox";
import { combineLayout, printLayout } from "./printLayout";
import * as THREE from "three";
import type { MeshData } from "../cad/types";

function toGeometry(m: MeshData): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(m.positions, 3));
  g.setIndex(new THREE.BufferAttribute(m.indices, 1));
  g.computeVertexNormals();
  return g;
}

function translateMesh(mesh: MeshData, dx = 0, dy = 0, dz = 0): MeshData {
  const positions = new Float32Array(mesh.positions.length);
  for (let i = 0; i < mesh.positions.length; i += 3) {
    positions[i] = mesh.positions[i] + dx;
    positions[i + 1] = mesh.positions[i + 1] + dy;
    positions[i + 2] = mesh.positions[i + 2] + dz;
  }
  return {
    positions,
    indices: new Uint32Array(mesh.indices),
  };
}

export function placeMeshOnBed(mesh: MeshData): MeshData {
  const z = computeAabb(mesh.positions).min[2];
  return z === 0 ? mesh : translateMesh(mesh, 0, 0, -z);
}

export function combineForPrint(base: MeshData, lid: MeshData, gap = 5): MeshData {
  return combineLayout(printLayout(base, lid, 0, gap));
}

export async function downloadStl(mesh: MeshData, filename: string): Promise<void> {
  const { STLExporter } = await import("three/examples/jsm/exporters/STLExporter.js");
  const geom = toGeometry(placeMeshOnBed(mesh));
  const obj = new THREE.Mesh(geom);
  const exporter = new STLExporter();
  const ab = exporter.parse(obj, { binary: true }) as unknown as DataView;
  const blob = new Blob([new Uint8Array(ab.buffer as ArrayBuffer)], { type: "model/stl" });
  geom.dispose();
  downloadBlob(blob, filename);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

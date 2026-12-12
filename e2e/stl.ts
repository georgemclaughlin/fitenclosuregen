import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

export async function downloadPart(page: Page, part: "base" | "lid") {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: `Download ${part}.stl` }).click(),
  ]);
  const bytes = await readFile(await download.path());
  const count = bytes.readUInt32LE(80);
  const positions = new Float32Array(count * 9);
  for (let tri = 0; tri < count; tri++) {
    for (let i = 0; i < 9; i++) positions[tri*9+i] = bytes.readFloatLE(84 + tri*50 + 12 + i*4);
  }
  return { positions, indices: Uint32Array.from({ length: count*3 }, (_, i) => i) };
}

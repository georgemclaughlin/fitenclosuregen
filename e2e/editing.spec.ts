import { downloadPart } from "./stl";
import { meshContainsPoint } from "../src/cad/mesh-inspect";
import { test, expect, type Page } from "@playwright/test";

async function sample(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Try a sample" }).click();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({ timeout: 30_000 });
  const canvas = page.locator("canvas").first();
  const box = (await canvas.boundingBox())!;
  return { canvas, x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test("place a circular cutout by clicking the lid and undo it", async ({ page }) => {
  const { x, y } = await sample(page);
  await page.getByRole("button", { name: "Cutout", exact: true }).click();
  await page.getByRole("button", { name: "Circle", exact: true }).click();
  await page.mouse.move(x, y - 90);
  await page.screenshot({ path: "e2e/screenshots/cutout-hover.png" });
  await page.mouse.click(x, y - 90);
  await expect(page.getByLabel("Cutout face")).toHaveValue("+z");
  await expect(page.getByLabel("Cutout shape")).toHaveValue("circle");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByLabel("Cutout face")).toHaveCount(0);
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await page.getByRole("button", { name: "Place on face" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Assembly", exact: true })).toBeVisible();
});

test("drag an axis and undo one gesture", async ({ page }) => {
  const { canvas, x, y } = await sample(page);
  await canvas.click();
  await expect(page.getByRole("button", { name: "Move", exact: true })).toBeVisible();
  await page.screenshot({ path: "e2e/screenshots/move-handles.png" });
  await page.mouse.move(x, y - 42);
  await page.mouse.down();
  await page.mouse.move(x, y - 80, { steps: 10 });
  await page.mouse.up();
  const z = page.getByLabel("z", { exact: true });
  await expect(z).not.toHaveValue("0");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(z).toHaveValue("0");
});

test("lid screw settings update the footprint and survive a project round trip", async ({ page }) => {
  await sample(page);
  await page.getByRole("button", { name: "Lid", exact: true }).click();
  await page.getByLabel("Lid screws").check();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await page.getByRole("button", { name: "±X walls" }).click();
  await page.getByLabel("Pilot Ø", { exact: true }).fill("2.3");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await page.getByRole("button", { name: "Print layout" }).click();
  await page.screenshot({ path: "e2e/screenshots/lid-screws.png" });
  const base = await downloadPart(page, "base");
  const lid = await downloadPart(page, "lid");
  // The sample has a 56.9 × 36.9 mm reinforced body. The exported lid
  // is rotated 180 degrees about X, so its corresponding hole uses -Y.
  for (const x of [-31.75, 31.75]) for (const y of [-12.75, 12.75]) {
    expect(meshContainsPoint(base, [x, y, 14])).toBe(false);
    expect(meshContainsPoint(base, [x, y, 10])).toBe(true);
    expect(meshContainsPoint(base, [x+1.4, y, 14])).toBe(true);
    expect(meshContainsPoint(lid, [x+1.4, -y, 1])).toBe(false);
    expect(meshContainsPoint(lid, [x+2, -y, 1])).toBe(true);
  }
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save" }).click()]);
  await page.getByLabel("Lid screws").uncheck();
  await page.locator('input[accept^=".dropfit"]').setInputFiles(await download.path());
  await expect(page.getByLabel("Pilot Ø", { exact: true })).toHaveValue("2.3");
  await expect(page.getByRole("button", { name: "±X walls" })).toHaveAttribute("aria-pressed", "true");
});

test("rotate around a handle, then return to orbit", async ({ page }) => {
  const { canvas, x, y } = await sample(page);
  await canvas.click();
  await page.getByRole("button", { name: "Rotate", exact: true }).click();
  await page.screenshot({ path: "e2e/screenshots/rotate-handles.png" });
  await page.mouse.move(x + 62, y);
  await page.mouse.down();
  await page.mouse.move(x + 45, y + 55, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByText(/Rotation \(°\)/)).not.toHaveText("Rotation (°): 0, 0, 0");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Click a part to edit")).toBeVisible();
});

test("insert and head pockets survive export, validation and reopening", async ({ page }) => {
  await sample(page);
  await page.getByRole("button", { name: "Lid", exact: true }).click();
  await page.getByLabel("Lid screws").check();
  await page.getByLabel("Heat-set insert pockets").check();
  await page.getByLabel("Recess screw heads").check();
  const recess = page.getByLabel("Recess", { exact: true });
  await recess.fill("6");
  await expect(page.getByText(/Reduce head recess depth/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Download lid.stl" })).toBeDisabled();
  await recess.fill("4.3");
  await expect(page.locator(".check-count")).toHaveText("1");
  await expect(page.locator(".design-checks")).toContainText("1 mm of material");
  await recess.fill("2.4");
  await page.getByLabel("Pocket", { exact: true }).fill("5.5");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await expect(page.locator(".check-count")).toHaveCount(0);
  await page.getByRole("img", { name: "Screw boss cross-section" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: "e2e/screenshots/screw-section.png" });
  const base = await downloadPart(page, "base");
  const lid = await downloadPart(page, "lid");
  // ±Y bosses, base seam at 15.2 above the floor, lid exterior at print Z = 0.
  for (const x of [-22.75, 22.75]) for (const y of [-21.75, 21.75]) {
    expect(meshContainsPoint(base, [x+1.9, y, 9.8])).toBe(false);
    expect(meshContainsPoint(base, [x+1.9, y, 9.6])).toBe(true);
    expect(meshContainsPoint(lid, [x+2.8, -y, 2.3])).toBe(false);
    expect(meshContainsPoint(lid, [x+2.8, -y, 2.5])).toBe(true);
  }
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save" }).click()]);
  await page.getByLabel("Lid screws").uncheck();
  await page.locator('input[accept^=".dropfit"]').setInputFiles(await download.path());
  await expect(recess).toHaveValue("2.4");
  await expect(page.getByLabel("Pocket", { exact: true })).toHaveValue("5.5");
});

test("export lists colliding parts and clears the warning when separated", async ({ page }) => {
  await sample(page);
  await page.getByRole("button", { name: "+ Box", exact: true }).click();
  const x = page.getByLabel("x", { exact: true }).last();
  await x.fill("0");
  await expect(page.locator(".check-count")).toHaveText("1");
  await page.getByRole("button", { name: "Export ↓" }).click();
  await expect(page.locator(".design-checks")).toContainText(/Sensor module.*overlap/);
  await page.getByRole("button", { name: "Show in 3D" }).click();
  await expect(page.getByText("Highlighted in red")).toBeVisible();
  await page.getByRole("button", { name: "Edit part", exact: true }).click();
  const part = page.getByLabel("Selected part", { exact: true });
  await expect(part.locator("option:checked")).toContainText("Sensor module");
  await page.getByLabel("Part opacity").press("Home");
  await part.selectOption({ index: 1 });
  await expect(page.getByLabel("Part opacity")).toHaveValue("1");
  await x.fill("40");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await expect(page.locator(".check-count")).toHaveCount(0);
});

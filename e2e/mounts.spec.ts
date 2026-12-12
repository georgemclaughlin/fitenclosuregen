import { expect, test } from "@playwright/test";
import { downloadPart } from "./stl";
import { meshContainsPoint } from "../src/cad/mesh-inspect";

test("inspect posts, undo, export the base and restore the pattern", async ({ page }) => {
  await page.goto("/");
  const sample = page.getByRole("button", { name: "Try a sample" });
  await expect(sample).toBeVisible();
  await page.screenshot({ path: "e2e/screenshots/start.png" });
  await sample.click();
  const ready = page.getByText(/^Ready\.$/);
  await expect(ready).toBeVisible({ timeout: 30_000 });
  const toggle = page.getByLabel("PCB standoffs");
  await toggle.check();
  await expect(ready).toBeVisible();
  await page.getByRole("button", { name: "Base only" }).click();
  await page.getByLabel("Hole Ø", { exact: true }).fill("7");
  await expect(page.getByRole("alert")).toContainText("smaller");
  await expect(page.getByRole("button", { name: "Download 3MF" })).toBeDisabled();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(ready).toBeVisible();
  await page.getByLabel("Drill through floor").check();
  await expect(ready).toBeVisible();
  await toggle.evaluate(el => el.scrollIntoView({block: "start"}));
  await page.screenshot({ path: "e2e/screenshots/post-editor.png" });
  await page.getByRole("button", { name: "Hide tools" }).click();
  await expect(page.locator("#tools")).toBeHidden();
  await page.getByRole("button", { name: "Export ↓" }).click();
  const mesh = await downloadPart(page, "base");
  expect(meshContainsPoint(mesh, [20, 10, 0.5])).toBe(false);
  expect(meshContainsPoint(mesh, [22, 10, 5])).toBe(true);
  await expect(page.getByText("Autosaved locally")).toBeVisible();
  await page.reload();
  await expect(toggle).toBeChecked();
  await expect(page.getByLabel("Drill through floor")).toBeChecked();
});

test("compact editor and toolbar fit a mobile screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Try a sample" }).click();
  await page.getByLabel("PCB standoffs").check();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Base only" }).click();
  await page.getByLabel("PCB standoffs").evaluate(el => el.scrollIntoView({block: "start"}));
  await page.screenshot({ path: "e2e/screenshots/mobile-posts.png" });
  for (const selector of [".project-bar", ".app-sidebar", ".view-tools"]) {
    expect(await page.locator(selector).evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
});

test("independent posts move, delete and export with the board", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Try a sample"}).click();
  await page.getByLabel("PCB standoffs").check();
  await page.getByLabel("Independent posts").check();
  await page.getByRole("button",{name:"Remove post 4"}).click();
  await page.getByLabel("P1 X",{exact:true}).fill("-13");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({ timeout: 30000 });
  const base = await downloadPart(page,"base");
  expect(meshContainsPoint(base,[-11,-10,4])).toBe(true);
  expect(meshContainsPoint(base,[-18,-10,4])).toBe(false);
  expect(meshContainsPoint(base,[22,10,4])).toBe(false);
});

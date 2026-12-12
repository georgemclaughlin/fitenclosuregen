import { expect, test, type Page } from "@playwright/test";
import { findFixture } from "./fixtures";
import { downloadPart } from "./stl";
import { meshContainsPoint } from "../src/cad/mesh-inspect";

async function openEditor(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Try a sample" }).click();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Add cutout", exact: true }).click();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Move opening" })).toBeVisible();
}

async function drag(page: Page, name: string, dx: number, dy: number, cancel = false) {
  const button = page.getByRole("button", { name, exact: true });
  const bounds = (await button.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 6 });
  if (cancel) await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
}

test("move and size a wall opening, cancel and undo drags, and check the exported STL", async ({ page }) => {
  await openEditor(page);
  const u = page.getByLabel("u", { exact: true });
  const w = page.getByLabel("w", { exact: true });
  const h = page.getByLabel("h", { exact: true });
  await page.getByLabel("Movement snap").selectOption("1");
  const face = page.locator(".face-guides rect").first();
  const px = (await face.boundingBox())!.width / 33.6;
  await drag(page, "Move opening", 9 * px, -2 * px);
  await expect(u).toHaveValue("19");
  await drag(page, "Change width", px, 0);
  await expect(w).toHaveValue("11");
  await drag(page, "Change height", 0, -px);
  await expect(h).toHaveValue("6");
  await drag(page, "Move opening", 50, 10, true);
  await expect(u).toHaveValue("19");
  await page.screenshot({ path: "e2e/screenshots/edit-opening.png" });
  const base = await downloadPart(page, "base");
  expect(meshContainsPoint(base, [27.5, 2.2, 7])).toBe(false);
  expect(meshContainsPoint(base, [27.5, 7.4, 9.8])).toBe(false);
  expect(meshContainsPoint(base, [27.5, 8, 7])).toBe(true);
  expect(meshContainsPoint(base, [27.5, -6.8, 5])).toBe(true);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(h).toHaveValue("4");
  await expect(w).toHaveValue("11");
  await expect(u).toHaveValue("19");
});

test("edit opposite faces with keyboard and resize a circle on a narrow display", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openEditor(page);
  await page.getByLabel("Cutout face").selectOption("-x");
  await page.getByLabel("Cutout shape").selectOption("circle");
  await page.getByRole("button", { name: "Move opening" }).press("ArrowRight");
  await expect(page.getByLabel("u", { exact: true })).toHaveValue("9.5");
  await page.getByRole("button", { name: "Change diameter" }).press("ArrowRight");
  await expect(page.getByLabel("Ø", { exact: true })).toHaveValue("4.5");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await page.screenshot({ path: "e2e/screenshots/edit-circle.png" });
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("button", { name: "Assembly", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit face" }).click();
  await page.getByRole("button", { name: "Center opening" }).click();
  await expect(page.getByLabel("u", { exact: true })).toHaveValue("16.8");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Assembly", exact: true })).toBeVisible();
});

test("preview an imported solid with clearance, fit once and undo", async ({ page }) => {
  await page.goto("/");
  await page.locator('input[accept^=".stl"]').first().setInputFiles(findFixture("obj")!);
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Add cutout", exact: true }).click();
  await page.getByRole("button", { name: "Fit part" }).click();
  await page.getByLabel("Clearance per side (mm)").fill("0.4");
  await page.screenshot({ path: "e2e/screenshots/fit-projection.png" });
  await page.getByRole("button", { name: "Fit rectangle" }).click();
  await expect(page.getByLabel("w", { exact: true })).toHaveValue("8.8");
  await expect(page.getByLabel("h", { exact: true })).toHaveValue("4.8");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByLabel("w", { exact: true })).toHaveValue("9");
});

test("rounded vent rows preserve the webs in the STL and undo together", async ({ page }) => {
  await openEditor(page);
  await page.getByLabel("Radius", { exact: true }).fill("2");
  await page.getByLabel("u", { exact:true }).fill("16.8");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await page.getByRole("button", { name:"Vents", exact:true }).click();
  await page.getByLabel("Columns").fill("10");
  const apply = page.getByRole("button",{name:"Create vents"});
  await expect(apply).toBeDisabled();
  await page.getByLabel("Columns").fill("3");
  await page.getByLabel("Gap (mm)").fill("2");
  await page.screenshot({ path:"e2e/screenshots/vent-grid.png" });
  await apply.click();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await expect(page.getByLabel("Radius", {exact:true})).toHaveCount(3);
  const base = await downloadPart(page,"base");
  for (const y of [-11,0,11]) {
    expect(meshContainsPoint(base,[27.5,y,5])).toBe(false);
    expect(meshContainsPoint(base,[27.5,y+4.2,6.7])).toBe(true);
  }
  expect(meshContainsPoint(base,[27.5,5.5,5])).toBe(true);
  await page.getByRole("button",{name:"Undo"}).click();
  await expect(page.getByLabel("Radius",{exact:true})).toHaveValue("2");
});

test("follow an imported solid after the body changes, then unlink in place", async ({page}) => {
  await page.goto("/");
  await page.locator('input[accept^=".stl"]').first().setInputFiles(findFixture("obj")!);
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({timeout:30000});
  await page.getByRole("button",{name:"Add cutout", exact:true}).click();
  await page.getByRole("button",{name:"Fit part"}).click();
  await page.getByLabel("Follow connector").check();
  await page.getByRole("button",{name:"Fit rectangle"}).click();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  await page.getByRole("button",{name:"Done",exact:true}).click();
  await page.getByRole("button",{name:"+ Box",exact:true}).click();
  await page.getByLabel("y",{exact:true}).first().fill("3");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible();
  const summary = page.locator(".hint").filter({hasText:"Linked to"});
  await expect(summary).toContainText("U 15.8");
  await page.getByRole("button",{name:"Unlink connector"}).click();
  await expect(page.getByLabel("u",{exact:true})).toHaveValue("15.8");
});

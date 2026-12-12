import { expect, test, type Page } from "@playwright/test";
import { downloadPart } from "./stl";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function sample(page: Page) {
  await page.goto("/");
  await button(page, "Try a sample").click();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({ timeout: 30_000 });
  const canvas = page.locator("canvas").first();
  const box = (await canvas.boundingBox())!;
  return { canvas, x: box.x + box.width/2, y: box.y + box.height/2 };
}

test("measure surfaces, switch to components, snap to real corners and escape", async ({ page }) => {
  const { x,y } = await sample(page);
  await button(page,"Measure").click();
  await expect(page.getByRole("status", { name: "Measurement" })).toContainText("first point");
  const info = page.getByRole("status", { name: "Measurement" });
  await page.mouse.click(x,y);
  await expect(info).toContainText("second point");
  await page.mouse.click(x+65,y);
  await expect(info).toContainText("ΔX");
  await page.screenshot({ path: "e2e/screenshots/ruler.png" });
  await button(page,"Parts only").click();
  await expect(info).toContainText("first point");
  await button(page,"Snap to vertex").click();
  await page.mouse.click(x-95,y);
  await page.mouse.click(x+95,y);
  await expect(info).toContainText("ΔX");
  // Every component corner lies on the 48 × 28 × 12 sample box.
  const deltas = await info.locator("small").first().innerText();
  expect(deltas).toMatch(/ΔX -?(0|48) · ΔY -?(0|28) · ΔZ -?(0|12)$/);
  expect(await info.locator("strong").innerText()).not.toBe("0 mm");
  await button(page,"Clear").click();
  await expect(info).toContainText("first point");
  await page.keyboard.press("Escape");
  await expect(button(page, "Measure")).toBeVisible();
});

test("part transparency and explosion preserve both exported meshes", async ({ page }) => {
  const { canvas } = await sample(page);
  const base = await downloadPart(page,"base");
  const lid = await downloadPart(page,"lid");
  await canvas.click();
  const alpha = page.getByLabel("Part opacity");
  await alpha.press("Home");
  await expect(alpha).toHaveValue("0.1");
  await button(page,"Done").click();
  await canvas.click();
  await expect(alpha).toHaveValue("0.1");
  await alpha.press("End");
  await button(page,"Exploded").click();
  await expect(button(page,"Move")).toHaveCount(0);
  await button(page,"Done").click();
  await page.getByLabel("Exploded spacing").press("ArrowRight");
  await page.screenshot({ path: "e2e/screenshots/exploded.png" });
  expect((await downloadPart(page,"base")).positions).toEqual(base.positions);
  expect((await downloadPart(page,"lid")).positions).toEqual(lid.positions);
});

test("open a highlighted warning from print mode and edit the affected opening", async ({ page }) => {
  await sample(page);
  for (let i=0; i<2; i++) {
    await button(page,"Add cutout").click();
    await expect(page.getByText(/^Ready\.$/)).toBeVisible();
    await button(page,"Done").click();
  }
  await button(page,"Print layout").click();
  await page.getByRole("button", { name: /^Export ↓/ }).click();
  await page.locator(".design-checks li").filter({ hasText:"touch or overlap" }).getByRole("button").click();
  await expect(page.getByText("Highlighted in red")).toBeVisible();
  await page.screenshot({ path: "e2e/screenshots/inspect-cutouts.png" });
  await button(page,"Edit opening").click();
  await expect(button(page,"Move opening")).toBeVisible();
});

test("mobile viewport tools stay within the canvas", async ({page}) => {
  await page.setViewportSize({ width:390,height:844 });
  const { canvas } = await sample(page);
  await canvas.click();
  await page.screenshot({path:"e2e/screenshots/inspect-mobile.png"});
  for (const name of ["Assembly","Exploded","Base only","Print layout","Measure"]) {
    await button(page,name).click();
    expect(await page.locator(".view-tools").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
});

test("slice the case and save a dimension in the project and report", async ({page}) => {
  const {x,y} = await sample(page);
  await button(page,"Section").click();
  await button(page,"X").click();
  await page.getByLabel("Section position").press("ArrowRight");
  await button(page,"Reverse").click();
  await button(page,"Reverse").click();
  await page.screenshot({path:"e2e/screenshots/section.png"});
  await button(page,"Done").click();
  await button(page,"Measure").click();
  await expect(page.getByRole("status", { name: "Measurement" })).toContainText("first point");
  await page.mouse.click(x,y);
  await page.mouse.click(x+70,y);
  await page.getByLabel("Dimension name").fill("Lid <width>");
  await button(page,"Save dimension").click();
  await page.getByText(/Saved dimensions/).click();
  await page.getByRole("button",{name:/^Lid <width>/}).click();
  await expect(page.locator(".ruler-value")).toBeVisible();
  await button(page,"Done").click();
  const [file] = await Promise.all([page.waitForEvent("download"),button(page,"Download assembly report").click()]);
  const {readFile} = await import("node:fs/promises");
  const html = await readFile(await file.path(),"utf8");
  expect(html).toContain("Lid &lt;width&gt;");
  expect(html).toContain("56.9 × 36.9");
  await expect(page.getByText("Autosaved locally")).toBeVisible();
  await page.reload();
  await button(page,"Measure").click();
  await expect(page.getByRole("status", { name: "Measurement" })).toContainText("first point");
  await expect(page.getByText(/Saved dimensions/)).toBeVisible();
});

import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";

test("sample to print layout and named 3MF objects", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try a sample" }).click();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("Project name").fill("Test & <Board>");
  await page.getByRole("button", { name: "Print layout" }).click();
  await page.getByRole("button", { name: "Export ↓" }).click();
  await page.getByLabel("Bed width").fill("80");
  await expect(page.getByText(/Exceeds bed/)).toBeVisible();
  await page.getByRole("button", { name: "Along Y" }).click();
  await expect(page.getByText(/Fits bed/)).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download 3MF" }).click(),
  ]);
  expect(file.suggestedFilename()).toBe("test-board.3mf");
  const archive = unzipSync(await readFile(await file.path()));
  const xml = strFromU8(archive["3D/3dmodel.model"]);
  const info = await page.evaluate(source => {
    const doc = new DOMParser().parseFromString(source, "application/xml");
    return {
      title: doc.querySelector("metadata")?.textContent,
      parts: Array.from(doc.querySelectorAll("object"), o => o.getAttribute("name")),
      items: doc.querySelectorAll("build item").length,
    };
  }, xml);
  expect(info).toEqual({ title: "Test & <Board>", parts: ["Base", "Lid"], items: 2 });
  // Independently read the downloaded package with the app's Three.js loader.
  await page.locator('input[accept^=".stl"]').first().setInputFiles({
    name: "test.3mf", mimeType: "model/3mf", buffer: await readFile(await file.path()),
  });
  await expect(page.locator('input[value="test.3mf"]')).toBeVisible({ timeout: 30_000 });
});

test("clicking a part reveals its editor and invalid sizes stay out of generation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Try a sample" }).click();
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Toggle Sensor module" }).click();
  await page.locator("#section-Items").click();
  await page.locator("canvas").first().click();
  const width = page.getByLabel("sx", { exact: true });
  await expect(width).toBeVisible();
  await width.fill("-3");
  await expect(width).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText(/Last valid value retained/)).toBeVisible();
  await width.blur();
  await expect(width).toHaveValue("48");
  await page.getByRole("button", { name: "sx increase" }).press("Enter");
  await expect(width).toHaveValue("48.5");
  await expect(page.getByText(/^Ready\.$/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Add cutout" }).click();
  await page.getByLabel("u", { exact: true }).fill("100");
  await expect(page.locator(".print-panel").getByText(/extends beyond/)).toBeVisible();
  expect(await page.locator(".app-sidebar").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

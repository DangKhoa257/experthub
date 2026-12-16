import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium, expect } from "@playwright/test";

const base = new URL(process.argv[2] ?? "http://localhost:45523");
const directory = process.argv[3] ?? "docs/screenshots";
const viewport = { width: 1280, height: 800 };
const hold = (page) => page.waitForTimeout(1200);
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();

try {
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
    recordVideo: { dir: "test-results/portfolio-recordings", size: viewport },
  });
  const page = await context.newPage();
  const writes = [];
  page.on("request", (request) => {
    if (!["GET", "HEAD"].includes(request.method())) writes.push(request.url());
  });
  await page.goto(new URL("/en", base).href);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Meet the right people");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(directory, "flagship-landing-en.png") });
  await hold(page);
  await page.getByRole("link", { name: "Explore Demo Mode" }).click();
  await expect(page.getByRole("heading", { name: "My appointments", exact: true })).toBeVisible();
  await hold(page);
  await context.setOffline(true);
  await page.getByRole("link", { name: "Explore experts", exact: true }).first().click();
  await page.getByLabel("Search by name or skill").fill("Figma");
  await page.getByRole("button", { name: "Save Đức Phúc" }).click();
  await page.getByRole("button", { name: "Choose Đức Phúc" }).click();
  await hold(page);
  await page.getByRole("button", { name: /Figma prototype feedback/ }).click();
  await page.getByRole("button", { name: "09:00", exact: true }).click();
  await hold(page);
  await page.getByRole("button", { name: "Confirm sample booking" }).click();
  await expect(page.getByText("Your appointment was booked in this simulation.")).toBeVisible();
  await page
    .locator(".portfolio-simulator")
    .evaluate((panel) => panel.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: join(directory, "flagship-demo-en.png") });
  await page
    .getByRole("textbox", { name: "Sample message", exact: true })
    .fill("Could we review the mobile booking flow?");
  await page.getByRole("button", { name: "Send sample message" }).click();
  await hold(page);
  await page.getByRole("button", { name: "Expert", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Expert dashboard" })).toBeVisible();
  await hold(page);
  await page.getByRole("button", { name: "Simulate the end of the consultation" }).click();
  await page.getByRole("button", { name: "Customer", exact: true }).click();
  await page.getByLabel("Sample rating").selectOption("5");
  await page.getByRole("button", { name: "Submit sample rating" }).click();
  await expect(page.getByText("Sample rating submitted · 5/5")).toBeVisible();
  await hold(page);
  expect(writes).toEqual([]);
  const video = page.video();
  await context.close();
  await video.saveAs(join(directory, "flagship-walkthrough.webm"));
  await video.delete();

  const mobile = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  await mobile.goto(new URL("/demo", base).href);
  await expect(mobile.getByRole("heading", { name: "Lịch hẹn của tôi" })).toBeVisible();
  await mobile.evaluate(() => document.fonts.ready);
  expect(
    await mobile.locator("body").evaluate((element) => element.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await mobile.screenshot({ path: join(directory, "flagship-demo-vi-mobile.png") });
} finally {
  await browser.close();
}

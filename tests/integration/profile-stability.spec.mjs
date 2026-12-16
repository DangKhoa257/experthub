import { expect, test } from "@playwright/test";
import { origin } from "./local-auth.mjs";

test.use({ viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true });

const base = process.env.EXPERTHUB_PROFILE_TEST_ORIGIN ?? origin;
const profiles = [
  { path: "/experts/bao-ngoc", locale: "vi", heading: "Lịch minh họa (GMT+7)" },
  { path: "/en/experts/bao-ngoc", locale: "en", heading: "Sample availability (GMT+7)" },
];

for (const { path, locale, heading } of profiles) {
  test(`${locale} profile paints its content and footer together on mobile`, async ({
    page,
    request,
  }) => {
    await page.addInitScript(() => {
      window.profileShifts = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.profileShifts.push({ value: entry.value, time: entry.startTime });
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    const response = await request.get(base + path);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain(`<html lang="${locale}"`);
    expect(html).not.toContain("data-profile-loading");

    await page.goto(base + path);
    await expect(page.getByRole("heading", { level: 1, name: "Bảo Ngọc" })).toBeVisible();
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    const shifts = await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return window.profileShifts;
    });
    let start = -Infinity;
    let previous = -Infinity;
    let session = 0;
    let cls = 0;
    for (const { value, time } of shifts) {
      if (time - previous >= 1000 || time - start >= 5000) {
        start = time;
        session = 0;
      }
      previous = time;
      session += value;
      cls = Math.max(cls, session);
    }
    expect(cls, JSON.stringify(shifts)).toBeLessThanOrEqual(0.1);
  });
}

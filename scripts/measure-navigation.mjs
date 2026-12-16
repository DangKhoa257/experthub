import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const [url, output] = process.argv.slice(2);
if (!url || !output) throw new Error("Usage: node scripts/measure-navigation.mjs URL OUTPUT_DIR");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.EXPERTHUB_BROWSER || undefined });
const previewToken = process.env.EXPERTHUB_VERCEL_TEST_BYPASS;
const site = new URL(url);
if (
  previewToken &&
  (site.protocol !== "https:" || !site.hostname.endsWith("-khoa-nox.vercel.app"))
) {
  await browser.close();
  throw new Error("The preview token is limited to ExpertHub's protected Vercel deployment URLs.");
}
const measurements = {};

try {
  for (const network of ["normal", "slow"]) {
    measurements[network] = [];
    for (let trial = 0; trial < 5; trial++) {
      const record = trial === 0 && network === "slow" && process.env.EXPERTHUB_RECORD_NAVIGATION;
      const context = await browser.newContext({
        viewport: { width: 1440, height: 940 },
        ...(record ? { recordVideo: { dir: output, size: { width: 1000, height: 653 } } } : {}),
      });
      try {
        if (previewToken) {
          const authenticated = await context.request.get(site.origin, {
            headers: {
              "x-vercel-protection-bypass": previewToken,
              "x-vercel-set-bypass-cookie": "true",
            },
            maxRedirects: 0,
          });
          if (!authenticated.ok() && authenticated.status() !== 307)
            throw new Error(`Preview authorization returned ${authenticated.status()}`);
        }
        const page = await context.newPage();
        if (network === "slow") {
          const cdp = await context.newCDPSession(page);
          await cdp.send("Network.enable");
          await cdp.send("Network.emulateNetworkConditions", {
            offline: false,
            latency: 150,
            downloadThroughput: 200_000,
            uploadThroughput: 94_000,
          });
        }
        await page.goto(url);
        const card = page
          .locator(".expertcard")
          .filter({ has: page.getByRole("heading", { name: "Quang Nam" }) });
        const link = card.getByRole("link", { name: /Xem hồ sơ/ });
        if (trial === 0 && network === "normal") {
          for (const width of [360, 768, 1440]) {
            await page.setViewportSize({ width, height: 940 });
            await page.screenshot({
              path: join(output, `landing-${width}.png`),
              animations: "disabled",
            });
          }
        }
        for (const run of ["first", "repeat"]) {
          await link.scrollIntoViewIfNeeded();
          await page.evaluate(() => {
            window.addEventListener(
              "click",
              () => {
                performance.mark("profile-click");
                const observer = new MutationObserver(() => {
                  if (
                    document.querySelector(
                      "[data-profile-loading], .profile-link-pending[data-pending]",
                    )
                  ) {
                    performance.mark("profile-feedback");
                    observer.disconnect();
                  }
                });
                observer.observe(document.body, {
                  childList: true,
                  subtree: true,
                  attributes: true,
                });
              },
              { capture: true, once: true },
            );
          });
          await link.click();
          await page.getByRole("heading", { name: "Quang Nam", level: 1 }).waitFor();
          const timing = await page.evaluate(() => {
            const start = performance.getEntriesByName("profile-click").at(-1)?.startTime;
            const feedback = performance.getEntriesByName("profile-feedback").at(-1)?.startTime;
            return {
              readyMs: start === undefined ? null : Math.round(performance.now() - start),
              feedbackMs:
                start === undefined || feedback === undefined || feedback < start
                  ? null
                  : Math.round(feedback - start),
            };
          });
          measurements[network].push({ trial, run, ...timing });
          if (trial === 0 && network === "normal" && run === "first") {
            await page.screenshot({
              path: join(output, "profile-1440.png"),
              animations: "disabled",
            });
          }
          await page.goBack();
          await link.waitFor();
        }
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}

await writeFile(join(output, "navigation.json"), JSON.stringify(measurements, null, 2) + "\n");
console.log(JSON.stringify(measurements));

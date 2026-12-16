import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { origin, password, requireLocalSupabase, verifiedCustomer } from "./local-auth.mjs";

test("stable localized URLs, page metadata and responsive language navigation", async ({
  page,
  request,
}, info) => {
  await page.goto(`${origin}/experts?category=data-ai`);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await page.getByRole("link", { name: "EN · English", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/experts\?category=data-ai$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle("Explore fictional experts | ExpertHub");
  await expect(
    page.getByRole("heading", { name: "Find someone who fits your goals." }),
  ).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/experts$/);
  await expect(page.locator('link[hreflang="vi"]')).toHaveAttribute("href", /\.app\/experts$/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /share-en\.png$/,
  );
  const image = await request.get(`${origin}/brand/share-en.png`);
  expect(image.headers()["content-type"]).toContain("image/png");
  const robots = await request.get(`${origin}/robots.txt`);
  expect(await robots.text()).toContain("Disallow: /");
  await page.goto(origin);
  await expect(page).toHaveURL(/\/en$/);

  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/en",
      "/en/experts",
      "/en/experts/bao-ngoc",
      "/en/demo",
      "/en/auth/login",
    ]) {
      await page.goto(origin + route);
      expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
    if (width !== 768) {
      await page.goto(origin + "/en/demo");
      await page.screenshot({
        path: info.outputPath(`release-en-demo-${width}.png`),
        fullPage: true,
      });
    }
  }
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(axe.violations.map(({ id }) => id)).toEqual([]);
  await page.setViewportSize({ width: 360, height: 900 });
  await page.getByLabel("Open menu").click();
  await page.getByRole("link", { name: "VI · Tiếng Việt", exact: true }).click();
  await expect(page).toHaveURL(new URL("/demo", origin).href);
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
});

test("English booking receipts and account routes preserve locale after server actions", async ({
  page,
  request,
}) => {
  requireLocalSupabase();
  const customer = await verifiedCustomer(request);
  await page.goto(origin + "/en/account/inbox");
  await expect(page).toHaveURL(/\/en\/auth\/login$/);
  await page.getByLabel("Email").fill(customer.email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/account$/);
  await page.getByLabel("Display name").fill("Demo Reviewer");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Profile saved." })).toBeVisible();
  await page.goto(origin + "/en/experts/bao-ngoc");
  await expect(page.getByText("Data analytics advisor", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Choose a consultation time" }).click();
  await page
    .getByRole("link", { name: /^Choose a service/ })
    .last()
    .click();
  await page.getByRole("list", { name: "Available time slots" }).getByRole("link").first().click();
  await expect(page).toHaveURL(/\/en\/book\/bao-ngoc\/checkout/);
  await page.getByRole("button", { name: "Confirm demo booking" }).click();
  await expect(page).toHaveURL(/\/en\/bookings\/[^?]+\?status=reserved$/);
  await expect(page.getByRole("heading", { name: "Demo booking receipt" })).toBeVisible();
  await page.getByText("Cancel appointment", { exact: true }).click();
  await page.getByRole("button", { name: "Cancel demo booking" }).click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Booking cancelled and simulated payment refunded." }),
  ).toBeVisible();
});

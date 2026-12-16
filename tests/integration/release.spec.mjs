import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { origin, requireLocalSupabase } from "./local-auth.mjs";

test.beforeAll(requireLocalSupabase);

test("visitor routes, keyboard navigation, security headers and responsive v1.1", async ({
  page,
}, info) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const routes = [
    ["landing", "/", /Gặp đúng người/],
    ["catalog", "/experts", /Gặp người phù hợp/],
    ["match-empty", "/experts?mode=match&q=zzzzyyyxx", /Chưa có hồ sơ phù hợp/],
    ["expert-profile", "/experts/bao-ngoc", /Bảo Ngọc/],
    ["calendar", "/book/bao-ngoc", /Chọn lịch tư vấn/],
    ["sign-in", "/auth/login", /^Đăng nhập$/],
    ["sign-up", "/auth/register", /^Tạo tài khoản$/],
    ["recovery", "/auth/recover", /Khôi phục mật khẩu/],
    ["portfolio-demo", "/demo", /Trải nghiệm đặt lịch mẫu/],
  ];
  for (const [name, url, title] of routes) {
    const response = await page.goto(origin + url);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["referrer-policy"]).toBe("strict-origin");
    expect(response.headers()["x-powered-by"]).toBeUndefined();
    if (url.startsWith("/auth")) {
      expect(response.headers()["cache-control"]).toContain("no-store");
      expect(response.headers()["x-robots-tag"]).toContain("noindex");
    }
    await expect(page.getByRole("heading", { name: title }).first()).toBeVisible();
    for (const width of [360, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const render = await page.locator("main").evaluate((main) => ({
        lang: document.documentElement.lang,
        width: document.body.scrollWidth,
        font: getComputedStyle(main).fontFamily,
      }));
      expect(render.lang).toBe("vi");
      expect(render.font).toContain("Inter Variable");
      expect(render.width, `${name} at ${width}px`).toBeLessThanOrEqual(width);
      if (
        [360, 1440].includes(width) &&
        ["landing", "catalog", "expert-profile", "calendar", "sign-in", "portfolio-demo"].includes(
          name,
        )
      ) {
        await page.screenshot({
          path: info.outputPath(`release-${name}-${width}.png`),
          fullPage: name !== "catalog",
        });
      }
    }
    if (["landing", "catalog", "expert-profile", "sign-in", "portfolio-demo"].includes(name)) {
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        audit.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map(({ target }) => target),
        })),
        name,
      ).toEqual([]);
    }
  }

  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto(origin);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Chuyển đến nội dung chính" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
  await page.getByLabel("Mở menu").press("Enter");
  await expect(page.getByRole("navigation", { name: "Điều hướng di động" })).toBeVisible();
  await page
    .getByRole("navigation", { name: "Điều hướng di động" })
    .getByRole("link", { name: "Khám phá" })
    .press("Enter");
  await expect(page).toHaveURL(/\/experts$/);
  const help = page.getByRole("button", { name: "Trung tâm trợ giúp" });
  await help.press("Enter");
  await expect(page.getByRole("dialog", { name: "Trung tâm trợ giúp" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(help).toBeFocused();

  await page.goto(`${origin}/experts?mode=match&q=zzzzyyyxx`);
  await page.getByRole("link", { name: "Xem tất cả chuyên gia" }).press("Enter");
  await expect(page).toHaveURL(/\/experts$/);
  await expect(page.getByText("72 hồ sơ minh họa")).toBeVisible();
  await page.goto(`${origin}/experts/khong-ton-tai`);
  await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();
  await page.goto(`${origin}/account/admin`);
  await expect(page).toHaveURL(/\/auth\/login$/);
});

test("brand assets, social destinations and pending profile navigation", async ({
  page,
  request,
}, info) => {
  const social = {
    Facebook: "https://www.facebook.com/dndkhoa20507",
    GitHub: "https://github.com/DangKhoa257",
    LinkedIn: "https://www.linkedin.com/in/do-nguyen-dang-khoa/",
    Instagram: "https://www.instagram.com/dnd205_khoa/",
  };
  for (const asset of [
    "favicon.ico",
    "favicon.svg",
    "apple-touch-icon.png",
    "brand/expert-hub-wordmark.svg",
    "brand/expert-hub-mono.svg",
  ]) {
    expect((await request.get(`${origin}/${asset}`)).ok(), asset).toBe(true);
  }
  await page.goto(origin);
  await expect(page.locator("header .brand img")).toHaveAttribute("src", /expert-hub-icon\.svg/);
  expect(
    await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.check('600 18px "Inter Variable"', "Nguyễn Đỗ Quang Việt");
    }),
  ).toBe(true);
  for (const [name, href] of Object.entries(social)) {
    const link = page.getByRole("link", { name: `${name} (mở thẻ mới)` });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }

  const quang = page
    .locator(".expertcard")
    .filter({ has: page.getByRole("heading", { name: "Quang Nam" }) })
    .getByRole("link", { name: /Xem hồ sơ/ });
  let release;
  const pause = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(/\/experts\/quang-nam\?.*_rsc=/, async (route) => {
    if (route.request().headers()["next-router-prefetch"] === "1") return route.continue();
    await pause;
    await route.continue();
  });
  try {
    await quang.press("Enter");
    await expect(
      page
        .locator('[data-profile-loading="true"], .profile-link-pending[data-pending="true"]')
        .first(),
    ).toBeVisible();
    await page.screenshot({ path: info.outputPath("release-navigation-feedback-1440.png") });
  } finally {
    release();
  }
  await expect(page.getByRole("heading", { name: "Quang Nam", level: 1 })).toBeVisible();
  await page.goBack();
  await expect(quang).toBeVisible();
  await quang.click();
  await expect(page.getByRole("heading", { name: "Quang Nam", level: 1 })).toBeVisible();
  await page.goBack();
  await page.evaluate(() => {
    const profileLinks = document.querySelectorAll(".expertcard .profile-link");
    profileLinks[0].click();
    profileLinks[1].click();
  });
  await expect(page.getByRole("heading", { name: "Thanh Vy", level: 1 })).toBeVisible();
  await expect(
    page.locator("[data-profile-loading], .profile-link-pending[data-pending]"),
  ).toHaveCount(0);
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { origin, requireLocalSupabase } from "./local-auth.mjs";

test.beforeAll(requireLocalSupabase);

test("visitor routes, keyboard navigation, security headers and responsive v0.3", async ({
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
      expect(render.font).toMatch(/Segoe UI|Arial/);
      expect(render.width, `${name} at ${width}px`).toBeLessThanOrEqual(width);
      if (
        [360, 1440].includes(width) &&
        ["landing", "catalog", "expert-profile", "calendar", "sign-in"].includes(name)
      ) {
        await page.screenshot({
          path: info.outputPath(`release-${name}-${width}.png`),
          fullPage: name !== "catalog",
        });
      }
    }
    if (["landing", "catalog", "expert-profile", "sign-in"].includes(name)) {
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

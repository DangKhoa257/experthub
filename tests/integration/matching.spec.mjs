import { expect, test } from "@playwright/test";
import { origin, requireLocalSupabase } from "./local-auth.mjs";

test.beforeAll(requireLocalSupabase);

test("keyword matching uses real service and availability constraints", async ({ page }) => {
  await page.goto(
    `${origin}/experts?mode=match&q=SQL&category=data-ai&duration=30&maxPrice=450000&availability=7`,
  );
  await expect(page.getByRole("status").filter({ hasText: "Gợi ý theo từ khóa" })).toBeVisible();
  const cards = page.locator(".expertcard");
  await expect(cards.first().getByRole("heading", { name: "Bảo Ngọc" })).toBeVisible();
  await expect(cards.first()).toContainText(/Gợi ý 1\s*·\s*SQL/);
  await expect(cards.first()).toContainText("GMT+7");
  expect(await cards.count()).toBeLessThanOrEqual(5);
  await page.goto(
    `${origin}/experts?mode=match&q=Python&category=data-ai&duration=60&maxPrice=350000&availability=7`,
  );
  await expect(page.getByRole("heading", { name: "Chưa có hồ sơ phù hợp" })).toBeVisible();
  await page.goto(`${origin}/experts?mode=match&q=${encodeURIComponent("thủy triều")}`);
  await expect(page.getByRole("heading", { name: "Chưa có hồ sơ phù hợp" })).toBeVisible();
});

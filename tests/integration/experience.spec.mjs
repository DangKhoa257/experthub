import { expect, test } from "@playwright/test";
import { origin, requireLocalSupabase } from "./local-auth.mjs";

test("portfolio demo is isolated and supports both fictional roles", async ({ page, browser }) => {
  const mutations = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") mutations.push(request.method());
  });
  await page.goto(origin + "/demo");
  await page.getByRole("button", { name: /Rà soát mục tiêu/ }).click();
  await page.getByRole("button", { name: "09:00" }).click();
  await page.getByRole("button", { name: "Xác nhận lịch mẫu" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã đặt lịch trong phiên mô phỏng.");
  await expect(page.getByLabel("Điểm đánh giá mẫu")).toHaveCount(0);
  await page.getByRole("button", { name: "Chuyên gia", exact: true }).click();
  await expect(page.getByText("09:00 · Đã đặt")).toBeVisible();
  await expect(page.getByRole("button", { name: "Tắt khung 09:00" })).toHaveCount(0);
  await page.getByRole("button", { name: "Tắt khung 14:00" }).click();
  await page.getByRole("button", { name: "Mô phỏng buổi đã kết thúc" }).click();
  await page.getByRole("button", { name: "Khách hàng", exact: true }).click();
  await page.getByLabel("Điểm đánh giá mẫu").selectOption("5");
  await page.getByRole("button", { name: "Gửi điểm đánh giá mẫu" }).click();
  await expect(page.getByText("Điểm đánh giá mẫu đã gửi · 5/5")).toBeVisible();
  await page.getByRole("button", { name: "Đặt lượt mới" }).click();
  await page.getByRole("button", { name: /Lập kế hoạch chuyển ngành/ }).click();
  await expect(page.getByRole("button", { name: "14:00" })).toHaveCount(0);
  await page.getByRole("button", { name: "09:00" }).click();
  await page.getByRole("button", { name: "Xác nhận lịch mẫu" }).click();
  await page.getByRole("button", { name: "Hủy lịch mẫu" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã hủy lịch và hoàn tiền mô phỏng.");
  expect(mutations).toEqual([]);

  const independent = await browser.newPage();
  await independent.goto(origin + "/demo");
  await expect(independent.getByRole("heading", { name: /Chọn dịch vụ mẫu/ })).toBeVisible();
  await independent.close();
  await page.reload();
  await expect(page.getByRole("heading", { name: /Chọn dịch vụ mẫu/ })).toBeVisible();
});

test("password visibility and UTF-8 validation work with a keyboard", async ({ page }) => {
  await requireLocalSupabase();
  await page.goto(origin + "/auth/register");
  const input = page.getByLabel("Mật khẩu", { exact: true });
  await input.fill("ậ".repeat(30));
  await expect(page.locator(".password-field").getByRole("alert")).toHaveText(/72 byte/);
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await input.fill("Chuỗi thử mật khẩu");
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
  const toggle = page.getByRole("button", { name: "Hiển thị mật khẩu" });
  await toggle.press("Enter");
  await expect(input).toHaveAttribute("type", "text");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.press("Space");
  await expect(input).toHaveAttribute("type", "password");
});

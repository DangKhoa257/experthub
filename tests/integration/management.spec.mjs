import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  key,
  origin,
  password,
  requireLocalSupabase,
  url,
  verifiedCustomer,
} from "./local-auth.mjs";

test.beforeAll(requireLocalSupabase);
test.use({ javaScriptEnabled: false });

async function signIn(page, email, path) {
  await page.goto(`${origin}/auth/login`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).press("Enter");
  await expect(page).toHaveURL(/\/account$/);
  await page.goto(origin + path);
}

async function checkLayout(page, name, testInfo) {
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    expect(await page.locator("html").evaluate((root) => root.lang)).toBe("vi");
    expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (width === 360 || width === 1440) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({
        path: testInfo.outputPath(`dashboard-${name}-${width}.png`),
        fullPage: true,
      });
    }
  }
}

test("expert workspace, customer history and admin moderation honor real role boundaries", async ({
  browser,
  request,
  page,
}, testInfo) => {
  test.setTimeout(120000);
  const customer = await verifiedCustomer(request);
  const expert = await verifiedCustomer(request);
  const admin = await verifiedCustomer(request);
  const profile = randomUUID();
  const booking = randomUUID();
  const slug = `management-${profile}`;
  for (const id of [profile, booking, customer.id, expert.id, admin.id])
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
  execFileSync(
    "supabase",
    [
      "db",
      "query",
      `
    with roles as (
      update public.user_roles set role = case when user_id = '${expert.id}' then 'expert'::public.app_role else 'admin'::public.app_role end
      where user_id in ('${expert.id}', '${admin.id}') returning user_id
    ), expert_profile as (
      insert into public.experts (id,owner_id,slug,display_name,headline,bio,experience_years,category_id,skills,published)
        select '${profile}',(select user_id from roles where user_id = '${expert.id}'),'${slug}','AAA QA Hư Cấu',
          'Tư vấn ứng dụng','Hồ sơ hư cấu kiểm thử',6,id,array['Thiết kế'],true
        from public.categories order by sort_order limit 1 returning id
    ), service as (
      insert into public.services (expert_id,title,description,duration_minutes,price_vnd)
        select id,'Tư vấn kiểm thử','Dịch vụ hư cấu',30,180000 from expert_profile returning id
    ), slot as (
      insert into public.slots (expert_id,starts_at,ends_at)
        select id,now()-interval '2 hours',now()-interval '90 minutes' from expert_profile returning *
    ), former_slot as (
      insert into public.slots (expert_id,starts_at,ends_at)
        select id,now()-interval '4 hours',now()-interval '210 minutes' from public.experts where slug='gia-huy' returning *
    ), former_booking as (
      insert into public.bookings (customer_id,expert_id,service_id,slot_id,starts_at,ends_at,price_vnd,service_title,expert_name,expert_slug,idempotency_key,status)
        select '${expert.id}',s.expert_id,s.id,t.id,t.starts_at,t.ends_at,330000,
          'Lịch từng đặt với vai trò khách','Gia Huy','gia-huy',gen_random_uuid(),'completed'
        from former_slot t join public.services s on s.expert_id=t.expert_id and s.duration_minutes=30
    )
    insert into public.bookings (id,customer_id,expert_id,service_id,slot_id,starts_at,ends_at,price_vnd,service_title,expert_name,expert_slug,idempotency_key)
      select '${booking}','${customer.id}','${profile}',service.id,slot.id,slot.starts_at,slot.ends_at,180000,
        'Tư vấn kiểm thử','AAA QA Hư Cấu','${slug}',gen_random_uuid() from service cross join slot;
  `,
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );

  const customerAttempt = await customer.client.rpc("admin_dashboard", {
    p_expert_page: 1,
    p_review_page: 1,
  });
  expect(customerAttempt.error?.code).toBe("42501");
  const expertAttempt = await expert.client.rpc("admin_set_expert_publication", {
    p_id: profile,
    p_published: false,
  });
  expect(expertAttempt.error?.code).toBe("42501");

  const expertSession = await browser.newContext({ javaScriptEnabled: false });
  const adminSession = await browser.newContext({ javaScriptEnabled: false });
  try {
    const expertPage = await expertSession.newPage();
    await signIn(expertPage, expert.email, "/account/expert");
    await expect(
      expertPage.getByRole("heading", { name: "Bảng điều khiển chuyên gia" }),
    ).toBeVisible();
    await expertPage.getByLabel("Chức danh").fill("Tư vấn giao diện tiếng Việt");
    await expertPage.getByRole("button", { name: "Lưu hồ sơ chuyên môn" }).press("Enter");
    await expect(expertPage.getByRole("status")).toHaveText("Đã lưu thay đổi.");
    await expertPage.getByText("Tạo dịch vụ", { exact: true }).click();
    const service = expertPage.locator("details[open] form");
    await service.getByLabel("Tên dịch vụ").fill("Rà soát trải nghiệm");
    await service.getByLabel("Mô tả").fill("Dịch vụ kiểm thử giao diện và khả năng truy cập.");
    await service.getByLabel("Giá mô phỏng (VND)").fill("225000");
    await service.getByLabel("Thời lượng").selectOption("60");
    await service.getByRole("button", { name: "Thêm dịch vụ" }).press("Enter");
    const serviceSummary = expertPage.getByText(/Rà soát trải nghiệm · \d+ phút · 225\.000đ/);
    await expect(serviceSummary).toBeVisible();
    await expertPage.getByText("Tạo khung giờ", { exact: true }).click();
    const slot = expertPage.locator("details[open] form");
    const day = new Date(Date.now() + 20 * 86400_000).toISOString().slice(0, 10);
    await slot.getByLabel("Bắt đầu (GMT+7)").fill(`${day}T10:00`);
    await slot.getByRole("button", { name: "Thêm khung giờ" }).press("Enter");
    await expect(expertPage.getByRole("status")).toHaveText("Đã lưu thay đổi.");
    await expect(expertPage.getByText(/10:00–10:30.*Đang mở/)).toBeVisible();
    const serviceFilters = expertPage.getByRole("navigation", { name: "Lọc dịch vụ" });
    await serviceFilters.getByRole("link", { name: "Đang mở" }).click();
    await expect(serviceFilters.getByRole("link", { name: "Đang mở" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(serviceSummary).toBeVisible();
    const slotFilters = expertPage.getByRole("navigation", { name: "Lọc khung giờ" });
    await slotFilters.getByRole("link", { name: "Còn trống" }).click();
    await expect(slotFilters.getByRole("link", { name: "Còn trống" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(expertPage.getByText(/10:00–10:30.*Đang mở/)).toBeVisible();
    await expertPage
      .locator("#pending")
      .getByRole("link", { name: /Xem lịch với AAA/ })
      .click();
    await expertPage.getByRole("button", { name: "Đánh dấu hoàn thành" }).press("Enter");
    await expect(expertPage.getByRole("status")).toHaveText("Đã đánh dấu lịch hẹn hoàn thành.");
    await expertPage.getByRole("link", { name: "← Lịch được phân công" }).click();
    await expect(expertPage.locator("#completed")).toContainText("Tư vấn kiểm thử");
    await expect(expertPage.locator("#completed")).not.toContainText(
      "Lịch từng đặt với vai trò khách",
    );
    await expect(expertPage.locator(".dashboard-counts")).toContainText("180.000đ");
    await checkLayout(expertPage, "expert", testInfo);

    await signIn(page, customer.email, "/bookings");
    await expect(page.getByRole("heading", { name: "Lịch hẹn của tôi" })).toBeVisible();
    await expect(page.locator("#completed")).toContainText("AAA QA Hư Cấu");
    await page
      .locator("#completed")
      .getByRole("link", { name: /Xem lịch với AAA/ })
      .click();
    await page.getByLabel("Điểm đánh giá").selectOption("5");
    await page.getByRole("textbox").fill("Đánh giá hư cấu từ kiểm thử dashboard.");
    await page.getByRole("button", { name: "Gửi đánh giá" }).press("Enter");
    await expect(page.getByRole("status")).toHaveText("Đã gửi đánh giá demo.");
    await page.getByRole("link", { name: "← Lịch hẹn của tôi" }).click();
    await checkLayout(page, "customer", testInfo);

    const adminPage = await adminSession.newPage();
    await signIn(adminPage, admin.email, "/account/admin");
    await expect(
      adminPage.getByRole("heading", { name: "Bảng điều khiển quản trị" }),
    ).toBeVisible();
    await expect(adminPage.locator("#transactions")).toContainText("Đã thanh toán");
    await adminPage.goto(`${origin}/bookings/${booking}`);
    await expect(adminPage.getByRole("heading", { name: "Biên nhận đặt lịch demo" })).toHaveCount(
      0,
    );
    await adminPage.goto(`${origin}/account/admin`);
    await adminPage.getByRole("button", { name: /Ẩn hồ sơ AAA QA Hư Cấu/ }).press("Enter");
    await expect(adminPage.getByRole("status")).toHaveText("Đã lưu thay đổi.");
    const review = adminPage
      .locator("#reviews li")
      .filter({ hasText: "Đánh giá hư cấu từ kiểm thử dashboard." });
    await review.getByRole("button", { name: /Ẩn đánh giá/ }).press("Enter");
    await expect(review).toContainText("Đang ẩn");
    const publicClient = createClient(url, key, { auth: { persistSession: false } });
    const hiddenExpert = await publicClient.from("catalog_experts").select("id").eq("id", profile);
    const hiddenReview = await publicClient.from("reviews").select("id").eq("expert_id", profile);
    expect(hiddenExpert.data).toEqual([]);
    expect(hiddenReview.data).toEqual([]);
    await checkLayout(adminPage, "admin", testInfo);
    await review.getByRole("button", { name: /Công khai đánh giá/ }).press("Enter");
    await expect(review).toContainText("Công khai");
    await adminPage.getByRole("button", { name: /Công khai hồ sơ AAA QA Hư Cấu/ }).press("Enter");
    await expect(adminPage.getByRole("button", { name: /Ẩn hồ sơ AAA QA Hư Cấu/ })).toBeVisible();
  } finally {
    await Promise.all([expertSession.close(), adminSession.close()]);
  }
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { origin, password, requireLocalSupabase, verifiedCustomer } from "./local-auth.mjs";

async function login(page, account, route) {
  await page.goto(origin + "/auth/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto(origin + route);
}

test("booking engagement delivers privately in two independent sessions", async ({
  page,
  browser,
  request,
}, info) => {
  requireLocalSupabase();
  test.setTimeout(120_000);
  const customer = await verifiedCustomer(request);
  const expert = await verifiedCustomer(request);
  const stranger = await verifiedCustomer(request);
  const booking = randomUUID();
  const profile = randomUUID();
  for (const id of [booking, profile, customer.id, expert.id])
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
  execFileSync(
    "supabase",
    ["db", "query", `update public.user_roles set role='expert' where user_id='${expert.id}'`],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  execFileSync(
    "supabase",
    [
      "db",
      "query",
      `
    with e as (
      insert into public.experts(id,owner_id,slug,display_name,headline,bio,experience_years,category_id,skills,published)
        select '${profile}','${expert.id}','engagement-${profile}','Chuyên gia trao đổi mẫu',
          'Tư vấn hư cấu','Hồ sơ kiểm thử',5,id,array['Thiết kế'],true
        from public.categories order by sort_order limit 1 returning *
    ), s as (
      insert into public.services(expert_id,title,description,duration_minutes,price_vnd)
        select id,'Tư vấn trao đổi','Thảo luận hư cấu',30,100000 from e returning *
    ), t as (
      insert into public.slots(expert_id,starts_at,ends_at)
        select id,now()-interval '2 hours',now()-interval '90 minutes' from e returning *
    )
    insert into public.bookings(id,customer_id,expert_id,service_id,slot_id,starts_at,ends_at,price_vnd,
      service_title,expert_name,expert_slug,idempotency_key)
      select '${booking}','${customer.id}',e.id,s.id,t.id,t.starts_at,t.ends_at,100000,
       s.title,e.display_name,e.slug,gen_random_uuid() from e,s,t;
  `,
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );

  const expertContext = await browser.newContext();
  try {
    const expertPage = await expertContext.newPage();
    const path = `/account/inbox/${booking}`;
    await login(page, customer, path);
    await login(expertPage, expert, "/account/inbox");
    await expect(page.locator('[data-connection="live"]')).toBeVisible({ timeout: 15_000 });
    await expect(expertPage.getByRole("link", { name: /Tư vấn trao đổi/ })).toBeVisible();
    await expertPage.getByLabel("Tìm cuộc trò chuyện").fill("Tư vấn");
    await expertPage.getByRole("button", { name: "Tìm", exact: true }).click();
    await expect(expertPage).toHaveURL(/\?q=/);
    await expect(expertPage.locator('[data-inbox-connection="live"]')).toBeVisible({
      timeout: 15_000,
    });

    await page.getByLabel("Nội dung tin nhắn").fill("Tôi muốn chuẩn bị câu hỏi trước.");
    await page.getByRole("button", { name: "Gửi", exact: true }).click();
    await expect(expertPage.getByRole("link", { name: /1 chưa đọc/ })).toBeVisible({
      timeout: 12_000,
    });
    await expertPage.getByRole("link", { name: /1 chưa đọc/ }).click();
    await expect(expertPage.getByRole("log")).toContainText("Tôi muốn chuẩn bị câu hỏi trước.");
    await expect(page.getByRole("log")).toContainText("Đã đọc", { timeout: 12_000 });
    await expect(expertPage.locator('[data-connection="live"]')).toBeVisible({ timeout: 15_000 });

    await expertContext.setOffline(true);
    await expect(expertPage.locator('[data-connection="offline"]')).toBeVisible();
    await expertPage.getByLabel("Nội dung tin nhắn").fill("Tôi sẽ gửi lại khi có mạng.");
    await expertPage.getByRole("button", { name: "Gửi", exact: true }).click();
    await expect(expertPage.getByRole("button", { name: "Gửi lại" })).toBeVisible();
    await page.getByLabel("Nội dung tin nhắn").fill("Tin nhắn trong lúc bạn mất kết nối.");
    await page.getByRole("button", { name: "Gửi", exact: true }).click();
    await expect(page.getByRole("log")).toContainText("Đã gửi");
    await expertContext.setOffline(false);
    await expect(expertPage.getByRole("log")).toContainText("Tin nhắn trong lúc bạn mất kết nối.", {
      timeout: 15_000,
    });
    await expertPage.getByRole("button", { name: "Gửi lại" }).click();
    await expect(page.getByRole("log")).toContainText("Tôi sẽ gửi lại khi có mạng.", {
      timeout: 12_000,
    });

    for (const width of [360, 768, 1024, 1440]) {
      await expertPage.setViewportSize({ width, height: 960 });
      expect(
        await expertPage.locator("body").evaluate((body) => body.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (width === 360 || width === 1440)
        await expertPage.screenshot({
          path: info.outputPath(`dashboard-chat-${width}.png`),
          fullPage: true,
        });
    }
    const axe = await new AxeBuilder({ page: expertPage })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(axe.violations.map(({ id }) => id)).toEqual([]);
    await expertPage.getByLabel(/Thông báo, \d+ chưa đọc/).click();
    await expect(expertPage.getByRole("link", { name: "Xem tất cả thông báo" })).toBeVisible();
    await expertPage.getByRole("link", { name: "Xem tất cả thông báo" }).click();
    await expect(expertPage.getByRole("link", { name: "Bạn nhận được tin nhắn mới" })).toHaveCount(
      2,
    );
    await expertPage.getByRole("button", { name: "Đã đọc", exact: true }).first().click();
    await expect(expertPage.getByRole("button", { name: "Đã đọc", exact: true })).toHaveCount(2);
    await expertPage.getByRole("button", { name: "Đánh dấu tất cả đã đọc" }).click();
    await expect(expertPage.getByLabel("Thông báo, 0 chưa đọc")).toBeVisible();
    await expertPage.goto(origin + "/en" + path);
    await expect(expertPage.locator("html")).toHaveAttribute("lang", "en");
    await expect(expertPage.getByLabel("Message", { exact: true })).toBeVisible();
    await expect(expertPage.getByRole("log")).toContainText("Tôi sẽ gửi lại khi có mạng.");
    await expect(expertPage.getByLabel("Notifications, unread: 0")).toBeVisible();

    const hidden = await stranger.client
      .from("booking_messages")
      .select("id")
      .eq("booking_id", booking);
    expect(hidden.data).toEqual([]);
    const denied = await stranger.client.rpc("engagement_inbox", { p_booking: booking });
    expect(denied.data).toEqual([]);
    const badSend = await stranger.client.rpc("send_booking_message", {
      p_booking: booking,
      p_id: randomUUID(),
      p_body: "Không có quyền",
    });
    expect(badSend.error?.code).toBe("42501");
    const badChannel = stranger.client.channel(`engagement:${customer.id}`, {
      config: { private: true },
    });
    try {
      const status = await new Promise((resolve) => badChannel.subscribe(resolve, 8000));
      expect(status).toBe("CHANNEL_ERROR");
    } finally {
      await stranger.client.removeChannel(badChannel);
    }

    await page.goto(origin + "/experts/bao-ngoc");
    const heart = page.getByRole("button", { name: "Lưu Bảo Ngọc" });
    await heart.click();
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    await expect(heart).toBeEnabled();
    await page.goto(origin + "/account/favorites");
    await expect(page.getByRole("heading", { name: "Bảo Ngọc" })).toBeVisible();
    expect((await stranger.client.from("favorite_experts").select("expert_id")).data).toEqual([]);
    await page.getByRole("button", { name: "Lưu Bảo Ngọc" }).click();
    await expect(page.getByText("Chưa có chuyên gia đã lưu để hiển thị.")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Chưa có chuyên gia đã lưu để hiển thị.")).toBeVisible();
  } finally {
    await expertContext.close();
  }
});

test("portfolio engagement survives offline and resets with the demo", async ({
  page,
  context,
}) => {
  const writes = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });
  await page.goto(origin + "/demo");
  await page.getByRole("button", { name: "Lưu chuyên gia mẫu" }).click();
  await expect(page.getByText(/Chuyên gia đã lưu · Minh Anh/)).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: /Rà soát mục tiêu/ }).click();
  await page.getByRole("button", { name: "09:00" }).click();
  await page.getByRole("button", { name: "Xác nhận lịch mẫu" }).click();
  await page.getByLabel("Nội dung tin nhắn mẫu").fill("Lời nhắn chỉ trong phiên này.");
  await page.getByRole("button", { name: "Gửi tin nhắn mẫu" }).click();
  await page.getByRole("button", { name: "Chuyên gia", exact: true }).click();
  await expect(page.getByText("Lời nhắn chỉ trong phiên này.")).toBeVisible();
  await page.getByText("Thông báo mẫu · 2 chưa đọc").click();
  await page.getByRole("button", { name: "Đánh dấu thông báo mẫu đã đọc" }).click();
  await expect(page.getByText("Thông báo mẫu · 0 chưa đọc")).toBeVisible();
  await context.setOffline(false);
  await page.reload();
  await expect(page.getByRole("button", { name: "Lưu chuyên gia mẫu" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  expect(writes).toEqual([]);
});

import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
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

async function options(client, slug, duration = 30) {
  const expert = await client.from("catalog_experts").select("id").eq("slug", slug).single();
  expect(expert.error).toBeNull();
  const [service, slots] = await Promise.all([
    client
      .from("services")
      .select("id,price_vnd")
      .eq("expert_id", expert.data.id)
      .eq("duration_minutes", duration)
      .single(),
    client
      .from("available_slots")
      .select("id,starts_at")
      .eq("expert_id", expert.data.id)
      .eq("duration_minutes", duration)
      .order("starts_at"),
  ]);
  expect(service.error).toBeNull();
  expect(slots.error).toBeNull();
  expect(slots.data.length).toBeGreaterThan(0);
  return { expert: expert.data.id, service: service.data, slots: slots.data };
}

test("concurrent reservations, idempotency, overlap and release use PostgreSQL state", async ({
  request,
}) => {
  test.setTimeout(90000);
  const a = await verifiedCustomer(request);
  const b = await verifiedCustomer(request);
  const publicApi = createClient(url, key, { auth: { persistSession: false } });
  const profile = await options(publicApi, "duc-phuc");
  const sameTime = await options(publicApi, "quang-nam");
  const args = { p_service: profile.service.id, p_slot: profile.slots[0].id, p_key: randomUUID() };
  const tampered = await a.client.rpc("reserve_booking", { ...args, p_price_vnd: 1 });
  expect(tampered.error?.code).toBe("PGRST202");
  const contenders = await Promise.all([
    a.client.rpc("reserve_booking", args),
    b.client.rpc("reserve_booking", args),
  ]);
  expect(contenders.filter((result) => !result.error)).toHaveLength(1);
  expect(contenders.find((result) => result.error)?.error?.message).toBe("slot_unavailable");
  const [winner, loser] = contenders[0].error ? [b, a] : [a, b];
  const id = contenders.find((result) => !result.error).data;
  const duplicates = await Promise.all([
    winner.client.rpc("reserve_booking", args),
    winner.client.rpc("reserve_booking", args),
  ]);
  expect(duplicates.map((result) => result.data)).toEqual([id, id]);
  const conflictingRetry = await winner.client.rpc("reserve_booking", {
    ...args,
    p_slot: profile.slots[1].id,
  });
  expect(conflictingRetry.error?.message).toBe("idempotency_mismatch");
  const overlappingSlot = sameTime.slots.find(
    (slot) => slot.starts_at === profile.slots[0].starts_at,
  );
  expect(overlappingSlot).toBeDefined();
  const overlap = await winner.client.rpc("reserve_booking", {
    p_key: randomUUID(),
    p_service: sameTime.service.id,
    p_slot: overlappingSlot.id,
  });
  expect(overlap.error?.code).toBe("23P01");
  const stored = await winner.client
    .from("bookings")
    .select("price_vnd,status")
    .eq("id", id)
    .single();
  expect(stored.data).toEqual({ price_vnd: profile.service.price_vnd, status: "confirmed" });
  expect(
    (await loser.client.from("bookings").select("id").eq("id", id).maybeSingle()).data,
  ).toBeNull();
  expect((await loser.client.rpc("cancel_booking", { p_booking: id })).error?.code).toBe("42501");
  expect(
    (await winner.client.rpc("review_booking", { p_booking: id, p_rating: 5, p_body: "Too soon" }))
      .error?.message,
  ).toBe("review_ineligible");
  expect((await publicApi.from("available_slots").select("id").eq("id", args.p_slot)).data).toEqual(
    [],
  );
  expect((await winner.client.rpc("cancel_booking", { p_booking: id })).error).toBeNull();
  const cancelled = await winner.client
    .from("bookings")
    .select("status,payment_status")
    .eq("id", id)
    .single();
  expect(cancelled.data).toEqual({ status: "cancelled", payment_status: "simulated_refunded" });
  const rebook = await loser.client.rpc("reserve_booking", args);
  expect(rebook.error).toBeNull();
  expect(rebook.data).not.toBe(id);
  expect((await winner.client.rpc("reserve_booking", args)).data).toBe(id);
  const fresh = { ...args, p_slot: profile.slots[1].id, p_key: randomUUID() };
  const repeated = await Promise.all([
    loser.client.rpc("reserve_booking", fresh),
    loser.client.rpc("reserve_booking", fresh),
  ]);
  expect(repeated.every(({ error }) => error === null)).toBe(true);
  expect(repeated[0].data).toBeTruthy();
  expect(repeated[0].data).toBe(repeated[1].data);
});

async function signIn(page, email) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập" }).press("Enter");
}

async function recordBookingLayout(page, name, info) {
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (width === 360 || width === 1440) {
      await page.screenshot({
        path: info.outputPath(`release-${name}-${width}.png`),
        fullPage: true,
      });
    }
  }
}

test("customer books, cancels, rebooks and reviews after expert completion", async ({
  page,
  request,
  browser,
}, info) => {
  test.setTimeout(120000);
  const customer = await verifiedCustomer(request);
  const expert = await verifiedCustomer(request);
  await page.goto(`${origin}/experts?skill=Python&duration=30&availability=7`);
  await expect(page.getByRole("heading", { name: "Minh Anh" })).toBeVisible();
  await page.goto(`${origin}/experts/minh-anh`);
  await page.getByRole("link", { name: "Chọn lịch tư vấn" }).click();
  await expect(page.getByText("Lịch trong 30 ngày tới theo giờ Việt Nam (GMT+7).")).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toHaveText("1 Dịch vụ");
  await page
    .getByRole("listitem")
    .filter({ hasText: "30 phút" })
    .getByRole("link", { name: /^Chọn dịch vụ/ })
    .first()
    .click();
  await expect(page.locator('[aria-current="step"]')).toHaveText("2 Ngày và giờ");
  const slots = page.getByRole("list", { name: "Khung giờ còn trống" });
  const selected = await slots.getByRole("link").first().getAttribute("href");
  await slots.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/auth\/login\?next=/);
  await signIn(page, customer.email);
  await expect(page.getByRole("heading", { name: "Xác nhận đặt lịch" })).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toHaveText("3 Xác nhận");
  await recordBookingLayout(page, "checkout", info);
  await expect(page.locator("form input:not([type=hidden])")).toHaveCount(0);
  await page.getByRole("button", { name: "Xác nhận đặt lịch demo" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Biên nhận đặt lịch demo" })).toBeVisible();
  await recordBookingLayout(page, "receipt", info);
  const firstReceipt = new URL(page.url()).pathname;
  await page.getByRole("link", { name: "← Lịch hẹn của tôi" }).click();
  await expect(page.getByRole("region", { name: "Sắp tới", exact: true })).toContainText(
    "Minh Anh",
  );
  await page.goto(origin + firstReceipt);
  await page.getByText("Hủy lịch hẹn", { exact: true }).click();
  await page.getByRole("button", { name: "Hủy lịch demo" }).press("Enter");
  await expect(page.getByText("Hoàn tiền mô phỏng", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Đặt lịch mới" }).click();
  await expect(page.locator(`a[href="${selected}"]`)).toBeVisible();
  await page.locator(`a[href="${selected}"]`).click();
  await page.getByRole("button", { name: "Xác nhận đặt lịch demo" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Biên nhận đặt lịch demo" })).toBeVisible();
  expect(new URL(page.url()).pathname).not.toBe(firstReceipt);

  // Create a historical appointment in the isolated database so the test needn't wait for a slot to end.
  const history = randomUUID();
  for (const id of [history, customer.id, expert.id]) expect(id).toMatch(/^[0-9a-f-]{36}$/);
  execFileSync(
    "supabase",
    [
      "db",
      "query",
      `
    with role_grant as (
      update public.user_roles set role = 'expert' where user_id = '${expert.id}' returning user_id
    ), assigned as (
      update public.experts set owner_id = (select user_id from role_grant)
      where slug = 'ha-linh' returning id, display_name, slug
    ), earlier as (
      insert into public.slots (expert_id, starts_at, ends_at)
      select id, now() - interval '2 hours', now() - interval '90 minutes' from assigned returning *
    )
    insert into public.bookings (id, customer_id, expert_id, service_id, slot_id, starts_at, ends_at, price_vnd, service_title, expert_name, expert_slug, idempotency_key)
    select '${history}', '${customer.id}', a.id, s.id, t.id, t.starts_at, t.ends_at, s.price_vnd, s.title, a.display_name, a.slug, gen_random_uuid()
    from assigned a join earlier t on t.expert_id = a.id join public.services s on s.expert_id = a.id and s.duration_minutes = 30
  `,
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const expertSession = await browser.newContext({ javaScriptEnabled: false });
  try {
    const expertPage = await expertSession.newPage();
    await expertPage.goto(`${origin}/auth/login`);
    await signIn(expertPage, expert.email);
    await expect(expertPage).toHaveURL(/\/account$/);
    await expertPage.goto(`${origin}/bookings/${history}`);
    await expertPage.getByRole("button", { name: "Đánh dấu hoàn thành" }).press("Enter");
    await expect(expertPage.getByText("Đã hoàn thành", { exact: true })).toBeVisible();
  } finally {
    await expertSession.close();
  }
  await page.goto(`${origin}/bookings/${history}`);
  await page.getByLabel("Điểm đánh giá").selectOption("5");
  await page.getByLabel("Nhận xét công khai").fill("Buổi tư vấn mẫu hữu ích.");
  await page.getByRole("button", { name: "Gửi đánh giá" }).press("Enter");
  await expect(page.getByText("Bạn đã đánh giá buổi tư vấn này.")).toBeVisible();
  await page.getByRole("link", { name: "Xem hồ sơ chuyên gia" }).click();
  await expect(page.getByText("Buổi tư vấn mẫu hữu ích.")).toBeVisible();
});

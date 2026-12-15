import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const origin = "http://localhost:3000";
const mail = "http://127.0.0.1:54324";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password = "example-test-password-01";
const newPassword = "example-test-password-02";
const inboxAddress = () => `qa-${randomUUID()}@example.test`;

test.use({ javaScriptEnabled: false });

test.beforeAll(() => {
  const target = url && new URL(url);
  if (!target || !["localhost", "127.0.0.1", "[::1]"].includes(target.hostname) || !key) {
    throw new Error("Auth integration requires a local Supabase URL and public key.");
  }
});

async function emailLink(request, address, type) {
  let link;
  await expect
    .poll(
      async () => {
        const result = await request.get(
          `${mail}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`,
        );
        if (!result.ok()) return false;
        const { messages } = await result.json();
        for (const { ID } of messages ?? []) {
          const message = await (await request.get(`${mail}/api/v1/message/${ID}`)).json();
          for (const match of (message.HTML ?? "").matchAll(/href="([^"]+)"/g)) {
            const candidate = new URL(match[1].replaceAll("&amp;", "&"));
            if (
              candidate.origin === origin &&
              candidate.pathname === "/auth/confirm" &&
              candidate.searchParams.get("type") === type
            ) {
              link = candidate.href;
              return true;
            }
          }
        }
        return false;
      },
      { timeout: 20000 },
    )
    .toBe(true);
  return link;
}

test("Supabase email confirmation, recovery and customer role", async ({ request }) => {
  test.setTimeout(60000);
  const address = inboxAddress();
  const api = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, flowType: "pkce" },
  });
  const redirectTo = `${origin}/auth/confirm`;
  const signup = await api.auth.signUp({
    email: address,
    password,
    options: { emailRedirectTo: redirectTo, data: { role: "admin" } },
  });
  expect(signup.error?.code ?? null).toBeNull();
  expect(signup.data.session).toBeNull();
  const confirmed = new URL(await emailLink(request, address, "signup"));
  const verified = await api.auth.verifyOtp({
    token_hash: confirmed.searchParams.get("token_hash"),
    type: "signup",
  });
  expect(verified.error?.code ?? null).toBeNull();
  expect(verified.data.session?.access_token).toBeTruthy();
  const ownRole = await api.from("user_roles").select("role").single();
  expect(ownRole.data?.role).toBe("customer");
  await api.auth.signOut({ scope: "local" });
  const recovery = await api.auth.resetPasswordForEmail(address, { redirectTo });
  expect(recovery.error?.code ?? null).toBeNull();
  const recovered = new URL(await emailLink(request, address, "recovery"));
  const recoverySession = await api.auth.verifyOtp({
    token_hash: recovered.searchParams.get("token_hash"),
    type: "recovery",
  });
  expect(recoverySession.error?.code ?? null).toBeNull();
  const changed = await api.auth.updateUser({ password: newPassword });
  expect(changed.error?.code ?? null).toBeNull();
  await api.auth.signOut({ scope: "local" });
  const login = await api.auth.signInWithPassword({ email: address, password: newPassword });
  expect(login.error?.code ?? null).toBeNull();
  expect(login.data.session?.access_token).toBeTruthy();
});

test("email signup, verification, session cookies, profile, logout, recovery and role gates", async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
  expect(url).toBeTruthy();
  expect(key).toBeTruthy();
  const address = inboxAddress();

  await page.goto(`${origin}/account`);
  await expect(page).toHaveURL(/\/auth\/login$/);
  await page.getByRole("link", { name: "Tạo tài khoản" }).click();
  await expect(page).toHaveURL(/\/auth\/register$/);
  await page.getByLabel("Email").fill(address);
  await page.getByLabel("Mật khẩu").fill(password);
  const signupForm = page.locator("main form");
  expect(await signupForm.evaluate((form) => form.checkValidity())).toBe(true);
  await signupForm.getByRole("button", { name: "Tạo tài khoản" }).press("Enter");
  await expect(page).toHaveURL(/status=email$/, { timeout: 15000 });

  const api = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const unverified = await api.auth.signInWithPassword({ email: address, password });
  expect(unverified.error?.code).toBe("email_not_confirmed");

  await page.goto(await emailLink(request, address, "signup"));
  await page.getByRole("button", { name: "Xác nhận và tiếp tục" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText(address)).toBeVisible();
  const cookie = (await page.context().cookies()).find(({ name }) =>
    /^sb-.*-auth-token(?:\.\d+)?$/.test(name),
  );
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe("Lax");
  await page.getByLabel("Tên hiển thị").fill("Khách Hư Cấu");
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await page.reload();
  await expect(page.getByLabel("Tên hiển thị")).toHaveValue("Khách Hư Cấu");
  await expect(page.getByRole("link", { name: "Tài khoản", exact: true })).toBeVisible();
  for (const area of ["admin", "expert"]) {
    await page.goto(`${origin}/account/${area}`);
    await expect(page).toHaveURL(/\/account\?status=forbidden$/);
    await expect(page.getByRole("status")).toHaveText(
      "Tài khoản của bạn không có quyền truy cập khu vực này.",
    );
  }
  await page.goto(`${origin}/account`);
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/auth\/login$/);
  await page.goto(`${origin}/account`);
  await expect(page).toHaveURL(/\/auth\/login$/);

  await page.getByRole("link", { name: "Quên mật khẩu?" }).click();
  await page.getByLabel("Email").fill(address);
  await page.getByRole("button", { name: "Gửi hướng dẫn" }).click();
  await expect(page).toHaveURL(/status=email$/);
  await page.goto(await emailLink(request, address, "recovery"));
  await page.getByRole("button", { name: "Xác nhận và tiếp tục" }).click();
  await expect(page).toHaveURL(/\/auth\/password$/);
  await page.getByLabel("Mật khẩu mới", { exact: true }).fill(newPassword);
  await page.getByLabel("Xác nhận mật khẩu", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Đặt mật khẩu mới" }).click();
  await expect(page).toHaveURL(/status=password$/);
  await page.getByRole("button", { name: "Đăng xuất" }).click();

  const oldLogin = await api.auth.signInWithPassword({ email: address, password });
  expect(oldLogin.error?.code).toBe("invalid_credentials");
  await page.getByLabel("Email").fill(address);
  await page.getByLabel("Mật khẩu").fill(newPassword);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto(`${origin}/experts`);
  await expect(page.getByText("72 hồ sơ minh họa")).toBeVisible();
  await page.goto(`${origin}/experts/minh-anh`);
  await expect(page.getByRole("heading", { name: "Lịch minh họa (GMT+7)" })).toBeVisible();
});

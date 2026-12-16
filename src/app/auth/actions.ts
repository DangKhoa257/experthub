"use server";
import { getI18n, localRedirect } from "@/lib/i18n-server";
import { cookies } from "next/headers";
import { languageCookie } from "@/lib/i18n";

import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { registrationCaptchaKey, reviewerOnly, siteUrl } from "@/lib/supabase/config";
import { safeCheckoutReturn } from "@/lib/booking";

const value = (form: FormData, key: string) => String(form.get(key) ?? "");
const emailValid = (email: string) =>
  email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const passwordValid = (password: string) =>
  password.length >= 10 && new TextEncoder().encode(password).length <= 72;
const callback = () => `${siteUrl()}/auth/confirm`;

async function rememberEmailLanguage() {
  const { language } = await getI18n();
  (await cookies()).set(languageCookie, language, {
    path: "/",
    sameSite: "lax",
    secure: siteUrl().startsWith("https:"),
    maxAge: 365 * 86400,
  });
}

export async function register(form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  if (reviewerOnly()) redirect("/auth/register");
  const email = value(form, "email").trim();
  const password = value(form, "password");
  if (!emailValid(email)) redirect("/auth/register?status=invalid");
  if (!passwordValid(password)) redirect("/auth/register?status=weak");
  const captchaToken = value(form, "cf-turnstile-response");
  if (registrationCaptchaKey() && !captchaToken) redirect("/auth/register?status=captcha");
  const client = await supabaseServer();
  if (!client) redirect("/auth/register?status=unavailable");
  const { error } = await client.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: callback(), ...(captchaToken && { captchaToken }) },
  });
  if (error?.code === "captcha_failed") redirect("/auth/register?status=captcha");
  if (error && error.code !== "user_already_exists" && error.code !== "email_exists") {
    redirect("/auth/register?status=failed");
  }
  await rememberEmailLanguage();
  redirect("/auth/register?status=email");
}

export async function login(form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  const email = value(form, "email").trim();
  const password = value(form, "password");
  const next = safeCheckoutReturn(form.get("next"));
  const errorPath = (status: string) =>
    `/auth/login?${new URLSearchParams({ status, ...(next ? { next } : {}) })}`;
  if (!emailValid(email) || !password || new TextEncoder().encode(password).length > 72)
    redirect(errorPath("invalid"));
  const captchaToken = value(form, "cf-turnstile-response");
  if (registrationCaptchaKey() && !captchaToken) redirect(errorPath("captcha"));
  const client = await supabaseServer();
  if (!client) redirect(errorPath("unavailable"));
  const { error } = await client.auth.signInWithPassword({
    email,
    password,
    ...(captchaToken && { options: { captchaToken } }),
  });
  if (error?.code === "captcha_failed") redirect(errorPath("captcha"));
  if (error?.status === 429) redirect(errorPath("rate"));
  if (error) redirect(errorPath("credentials"));
  redirect(next ?? "/account");
}

export async function recover(form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  if (reviewerOnly()) redirect("/auth/recover");
  const email = value(form, "email").trim();
  if (!emailValid(email)) redirect("/auth/recover?status=invalid");
  const captchaToken = value(form, "cf-turnstile-response");
  if (registrationCaptchaKey() && !captchaToken) redirect("/auth/recover?status=captcha");
  const client = await supabaseServer();
  if (!client) redirect("/auth/recover?status=unavailable");
  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo: callback(),
    ...(captchaToken && { captchaToken }),
  });
  if (error?.code === "captcha_failed") redirect("/auth/recover?status=captcha");
  await rememberEmailLanguage();
  redirect("/auth/recover?status=email");
}

export async function verifyEmail(form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  const token_hash = value(form, "token_hash");
  const type = value(form, "type");
  if (!/^[a-zA-Z0-9_-]{20,256}$/.test(token_hash) || (type !== "signup" && type !== "recovery")) {
    redirect("/auth/login?status=link");
  }
  const client = await supabaseServer();
  if (!client) redirect("/auth/login?status=unavailable");
  const { error } = await client.auth.verifyOtp({ token_hash, type });
  if (error) redirect("/auth/login?status=link");
  redirect(type === "recovery" ? "/auth/password" : "/account");
}

export async function updatePassword(form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  if (!(await currentUser())) redirect("/auth/login");
  const password = value(form, "password");
  if (!passwordValid(password)) redirect("/auth/password?status=weak");
  if (password !== value(form, "confirmPassword")) redirect("/auth/password?status=mismatch");
  const client = await supabaseServer();
  if (!client) redirect("/auth/login?status=unavailable");
  const { error } = await client.auth.updateUser({ password });
  if (error) redirect("/auth/password?status=failed");
  redirect("/account?status=password");
}

export async function logout() {
  const redirect: (path: string) => never = await localRedirect();
  const client = await supabaseServer();
  const result = await client?.auth.signOut({ scope: "local" });
  if (result?.error) redirect("/account?status=failed");
  redirect("/auth/login");
}

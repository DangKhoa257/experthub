import { expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const origin = "http://localhost:3000";
const mail = "http://127.0.0.1:54324";
export const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const password = "example-test-password-01";
export const inboxAddress = () => `qa-${randomUUID()}@example.test`;

export async function emailLink(request, address, type) {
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

export function requireLocalSupabase() {
  const target = url && new URL(url);
  if (!target || !["localhost", "127.0.0.1", "[::1]"].includes(target.hostname) || !key) {
    throw new Error("Auth integration requires a local Supabase URL and public key.");
  }
}

export async function verifiedCustomer(request) {
  requireLocalSupabase();
  const email = inboxAddress();
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signup = await client.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: origin + "/auth/confirm" },
  });
  expect(signup.error?.code ?? null).toBeNull();
  const link = new URL(await emailLink(request, email, "signup"));
  const verified = await client.auth.verifyOtp({
    token_hash: link.searchParams.get("token_hash"),
    type: "signup",
  });
  expect(verified.error?.code ?? null).toBeNull();
  expect(verified.data.user?.id).toBeTruthy();
  return { client, email, id: verified.data.user.id };
}

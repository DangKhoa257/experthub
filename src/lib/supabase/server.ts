import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { siteUrl, supabaseConfig } from "./config";
import type { Database } from "./database.types";

export function sessionCookieOptions() {
  return { httpOnly: true, sameSite: "lax" as const, secure: siteUrl().startsWith("https:") };
}

export const supabaseServer = cache(async () => {
  const config = supabaseConfig();
  if (!config) return null;
  const store = await cookies();
  return createServerClient<Database>(config.url, config.key, {
    cookieOptions: sessionCookieOptions(),
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        try {
          for (const { name, value, options } of values) store.set(name, value, options);
        } catch {
          // Server Components are read-only. Proxy owns refresh for render requests.
        }
      },
    },
  });
});

export const currentUser = cache(async () => {
  const client = await supabaseServer();
  if (!client) return null;
  const { data, error } = await client.auth.getUser();
  return error ? null : data.user;
});

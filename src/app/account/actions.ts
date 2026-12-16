"use server";
import { localRedirect } from "@/lib/i18n-server";

import { requireAccount } from "@/lib/supabase/account";

export async function updateProfile(form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  const { client, user } = await requireAccount();
  const display_name = String(form.get("display_name") ?? "").trim();
  if (!display_name || display_name.length > 80) redirect("/account?status=invalid");
  const { error } = await client.from("profiles").update({ display_name }).eq("id", user.id);
  redirect(error ? "/account?status=failed" : "/account?status=saved");
}

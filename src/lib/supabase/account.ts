import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { currentUser, supabaseServer } from "./server";
import type { Database } from "./database.types";

export type AccountRole = Database["public"]["Enums"]["app_role"];
export const roleNames: Record<AccountRole, string> = {
  customer: "Khách hàng",
  expert: "Chuyên gia",
  admin: "Quản trị viên",
};

export async function requireAccount() {
  await connection();
  const client = await supabaseServer();
  const user = await currentUser();
  if (!client || !user) redirect("/auth/login");
  const { data, error } = await client
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();
  if (error || !data) throw new Error("Unable to load account role.");
  return { client, user, role: data.role };
}

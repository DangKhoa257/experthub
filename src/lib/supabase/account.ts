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

export async function requireRole(role: "expert" | "admin") {
  const account = await requireAccount();
  if (account.role !== role) redirect("/account?status=forbidden");
  return account.client;
}

export async function requireExpertArea() {
  const client = await requireRole("expert");
  const { data: expertId, error } = await client.rpc("my_expert_id");
  if (error) throw new Error("Unable to locate assigned expert profile.");
  return { client, expertId };
}

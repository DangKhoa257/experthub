"use server";

import { requireAccount } from "@/lib/supabase/account";
import { loadMessages, loadNotices } from "@/lib/supabase/engagement";
import { uuid } from "@/lib/booking";

export async function inboxRows(search: string, page: number) {
  const { client } = await requireAccount();
  const { data, error } = await client.rpc("engagement_inbox", {
    p_search: typeof search === "string" ? search.slice(0, 100) : "",
    p_offset: Number.isInteger(page) && page > 0 ? Math.min(page, 330) * 30 : 0,
  });
  if (error) throw new Error("Unable to load inbox.");
  return data;
}

export async function messageHistory(booking: string, before?: string) {
  if (!uuid(booking) || (before && !/^\d{4}-\d\d-\d\dT[\d:.]+(?:Z|[+-]\d\d:\d\d)$/.test(before)))
    return [];
  const { client } = await requireAccount();
  return loadMessages(client, booking, before);
}

export async function sendMessage(booking: string, id: string, body: string) {
  if (
    !uuid(booking) ||
    !uuid(id) ||
    typeof body !== "string" ||
    !body.trim() ||
    [...body.trim()].length > 1000
  ) {
    return { error: "Tin nhắn cần từ 1 đến 1.000 ký tự." };
  }
  const { client } = await requireAccount();
  const { error } = await client.rpc("send_booking_message", {
    p_booking: booking,
    p_id: id,
    p_body: body,
  });
  return {
    error:
      error?.message === "message_limit"
        ? "Bạn đã gửi quá nhiều tin nhắn. Hãy thử lại sau."
        : error
          ? "Chưa gửi được tin nhắn. Hãy kiểm tra kết nối hoặc quyền truy cập."
          : null,
  };
}

export async function readMessages(booking: string, through: string) {
  if (!uuid(booking) || !uuid(through)) return;
  const { client } = await requireAccount();
  const { error } = await client.rpc("read_booking_messages", {
    p_booking: booking,
    p_through: through,
  });
  if (error) throw new Error("Unable to mark messages as read.");
}

export async function noticePage(page: number) {
  const { client } = await requireAccount();
  return loadNotices(client, 30, Number.isInteger(page) ? Math.max(0, Math.min(page, 330)) : 0);
}

export async function readNotices(id?: string) {
  if (id !== undefined && !uuid(id)) return false;
  const { client } = await requireAccount();
  const { error } = await client.rpc("read_engagement_notifications", id ? { p_id: id } : {});
  return !error;
}

export async function saveExpert(id: string, saved: boolean) {
  if (!uuid(id) || typeof saved !== "boolean") return false;
  const { client } = await requireAccount();
  const { error } = await client.rpc("set_favorite_expert", { p_expert: id, p_saved: saved });
  return !error;
}

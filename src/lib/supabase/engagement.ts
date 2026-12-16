import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import type { EngagementFeed } from "@/lib/engagement";

const noticeColumns = "id,booking_id,event_kind,created_at,read_at";
export const PAGE_SIZE = 30;

export async function loadNotices(client: SupabaseClient<Database>, size = PAGE_SIZE, page = 0) {
  const { data, error } = await client
    .from("engagement_notifications")
    .select(noticeColumns)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(page * size, (page + 1) * size - 1);
  if (error) throw new Error("Unable to load notifications.");
  return data;
}

export async function loadFeed(client: SupabaseClient<Database>): Promise<EngagementFeed> {
  const [notices, count, favorites] = await Promise.all([
    loadNotices(client, 5),
    client
      .from("engagement_notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null),
    client
      .from("favorite_experts")
      .select("expert_id")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (count.error || favorites.error) throw new Error("Unable to load engagement.");
  return {
    favorites: favorites.data.map((row) => row.expert_id),
    notices,
    unread: count.count ?? 0,
  };
}

export async function loadMessages(
  client: SupabaseClient<Database>,
  booking: string,
  before?: string,
) {
  const query = client
    .from("booking_messages")
    .select("*")
    .eq("booking_id", booking)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE);
  if (before) query.lt("created_at", before);
  const { data, error } = await query;
  if (error) throw new Error("Unable to load messages.");
  return data.reverse();
}

import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export const bookingColumns =
  "id,expert_id,expert_name,expert_slug,service_id,service_title,slot_id,starts_at,ends_at,price_vnd,status,payment_status,created_at" as const;
export type Booking = Pick<
  Database["public"]["Tables"]["bookings"]["Row"],
  | "id"
  | "expert_id"
  | "expert_name"
  | "expert_slug"
  | "service_id"
  | "service_title"
  | "slot_id"
  | "starts_at"
  | "ends_at"
  | "price_vnd"
  | "status"
  | "payment_status"
  | "created_at"
>;

export async function loadBookings(client: SupabaseClient<Database>) {
  const snapshotTime = Date.now();
  const rows: Booking[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client
      .from("bookings")
      .select(bookingColumns)
      .order("starts_at")
      .order("id")
      .range(offset, offset + 499);
    if (error) throw new Error("Unable to load permitted bookings.");
    rows.push(...data);
    if (data.length < 500) return { rows, snapshotTime };
  }
}

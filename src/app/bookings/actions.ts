"use server";
import { localRedirect } from "@/lib/i18n-server";

import { notFound } from "next/navigation";
import { uuid } from "@/lib/booking";
import { requireAccount } from "@/lib/supabase/account";

export async function reserve(slug: string, service: string, slot: string, key: string) {
  const redirect: (path: string) => never = await localRedirect();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || ![service, slot, key].every(uuid)) notFound();
  const { client } = await requireAccount();
  const { data, error } = await client.rpc("reserve_booking", {
    p_service: service,
    p_slot: slot,
    p_key: key,
  });
  if (error || !data)
    redirect(
      `/book/${slug}?service=${service}&status=${error?.message === "demo_booking_limit" ? "limit" : error?.code === "23P01" ? "overlap" : "unavailable"}`,
    );
  redirect(`/bookings/${data}?status=reserved`);
}

export async function cancel(id: string) {
  const redirect: (path: string) => never = await localRedirect();
  if (!uuid(id)) notFound();
  const { client } = await requireAccount();
  const { error } = await client.rpc("cancel_booking", { p_booking: id });
  redirect(`/bookings/${id}?status=${error ? "failed" : "cancelled"}`);
}

export async function complete(id: string) {
  const redirect: (path: string) => never = await localRedirect();
  if (!uuid(id)) notFound();
  const { client } = await requireAccount();
  const { error } = await client.rpc("complete_booking", { p_booking: id });
  redirect(`/bookings/${id}?status=${error ? "failed" : "completed"}`);
}

export async function review(id: string, form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  if (!uuid(id)) notFound();
  const rating = Number(form.get("rating"));
  const body = String(form.get("body") ?? "").trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || body.length > 500)
    redirect(`/bookings/${id}?status=invalid`);
  const { client } = await requireAccount();
  const { error } = await client.rpc("review_booking", {
    p_booking: id,
    p_rating: rating,
    p_body: body,
  });
  redirect(`/bookings/${id}?status=${error ? "failed" : "reviewed"}`);
}

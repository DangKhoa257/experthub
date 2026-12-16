"use server";
import { localRedirect } from "@/lib/i18n-server";

import { uuid } from "@/lib/booking";
import { requireExpertArea, requireRole } from "@/lib/supabase/account";

const value = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const validLength = (text: string, max: number) => text.length > 0 && text.length <= max;
const integer = (text: string, max: number) => /^\d+$/.test(text) && Number(text) <= max;
const validDuration = (minutes: number) => minutes === 30 || minutes === 60;

function expertResult(redirect: (path: string) => never, status: string, section: string): never {
  redirect(`/account/expert?status=${status}&section=${section}#${section}`);
}

export async function saveExpertProfile(form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  const { client, expertId } = await requireExpertArea();
  if (!expertId) expertResult(redirect, "failed", "profile");
  const display_name = value(form, "display_name");
  const headline = value(form, "headline");
  const bio = value(form, "bio");
  const experience = value(form, "experience");
  const skills = [
    ...new Set(
      value(form, "skills")
        .split(/[\n,]/)
        .map((skill) => skill.trim())
        .filter(Boolean),
    ),
  ];
  if (
    !validLength(display_name, 80) ||
    !validLength(headline, 120) ||
    !validLength(bio, 3000) ||
    !integer(experience, 60) ||
    skills.length === 0 ||
    skills.length > 20 ||
    skills.some((skill) => skill.length > 80)
  )
    expertResult(redirect, "invalid", "profile");

  const { error, data } = await client
    .from("experts")
    .update({ display_name, headline, bio, experience_years: Number(experience), skills })
    .eq("id", expertId)
    .select("id")
    .single();
  expertResult(redirect, error || !data ? "failed" : "saved", "profile");
}

export async function saveService(id: string | null, form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  const { client, expertId } = await requireExpertArea();
  if (!expertId || (id !== null && !uuid(id))) expertResult(redirect, "failed", "services");
  const title = value(form, "title");
  const description = value(form, "description");
  const price = value(form, "price");
  const duration_minutes = Number(value(form, "duration"));
  if (
    !validLength(title, 120) ||
    !validLength(description, 2000) ||
    !integer(price, 2147483647) ||
    !validDuration(duration_minutes)
  )
    expertResult(redirect, "invalid", "services");
  const fields = {
    title,
    description,
    price_vnd: Number(price),
    duration_minutes,
    active: form.has("active"),
  };
  const query = id
    ? client.from("services").update(fields).eq("id", id).eq("expert_id", expertId)
    : client.from("services").insert({ expert_id: expertId, ...fields });
  const { error, data } = await query.select("id").single();
  expertResult(
    redirect,
    error?.code === "23505" ? "duplicate" : error || !data ? "failed" : "saved",
    "services",
  );
}

export async function saveSlot(id: string | null, form: FormData) {
  const redirect: (path: string) => never = await localRedirect();
  const { client, expertId } = await requireExpertArea();
  if (!expertId || (id !== null && !uuid(id))) expertResult(redirect, "failed", "slots");
  const local = value(form, "starts_at");
  const start = Date.parse(`${local}:00+07:00`);
  const duration = Number(value(form, "duration"));
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local) ||
    !Number.isFinite(start) ||
    new Date(start + 7 * 3600_000).toISOString().slice(0, 16) !== local ||
    start <= Date.now() ||
    !validDuration(duration)
  )
    expertResult(redirect, "invalid-slot", "slots");
  const fields = {
    starts_at: new Date(start).toISOString(),
    ends_at: new Date(start + duration * 60_000).toISOString(),
    active: form.has("active"),
  };
  const query = id
    ? client.from("slots").update(fields).eq("id", id).eq("expert_id", expertId)
    : client.from("slots").insert({ expert_id: expertId, ...fields });
  const { error, data } = await query.select("id").single();
  const status =
    error?.code === "23P01"
      ? "overlap"
      : error?.message === "slot_has_booking"
        ? "reserved"
        : error || !data
          ? "failed"
          : "saved";
  expertResult(redirect, status, "slots");
}

export async function moderate(
  kind: "expert" | "review",
  id: string,
  published: boolean,
  path: string,
) {
  const redirect: (path: string) => never = await localRedirect();
  const client = await requireRole("admin");
  if (
    !uuid(id) ||
    (kind !== "expert" && kind !== "review") ||
    typeof published !== "boolean" ||
    !/^\/account\/admin\?experts=\d{1,7}&reviews=\d{1,7}$/.test(path)
  )
    redirect("/account/admin");
  const { error } = await client.rpc(
    kind === "expert" ? "admin_set_expert_publication" : "admin_set_review_publication",
    { p_id: id, p_published: published },
  );
  const section = kind === "expert" ? "experts" : "reviews";
  redirect(`${path}&status=${error ? "failed" : "saved"}&section=${section}#${section}`);
}

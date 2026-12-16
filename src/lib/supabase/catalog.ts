import "server-only";
import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { cache } from "react";
import { categories, experts, type CategorySlug, type Expert } from "@/lib/experts";
import { supabaseConfig } from "./config";
import type { Database } from "./database.types";
import { matchingFixtureCatalog, matchingFixtureEnabled } from "./matching-fixture";

type Service = Pick<
  Database["public"]["Tables"]["services"]["Row"],
  "id" | "title" | "description" | "duration_minutes" | "price_vnd"
>;
export type Slot = { id: string; starts_at: string; ends_at: string; duration_minutes: number };
export type CatalogExpert = Expert & { id?: string; experience?: number; services: Service[] };

export function publicClient() {
  const config = supabaseConfig();
  return (
    config &&
    createClient<Database>(config.url, config.key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
  );
}

async function readCatalog(slugs?: string[], category?: CategorySlug): Promise<CatalogExpert[]> {
  const client = publicClient();
  if (!client && matchingFixtureEnabled()) {
    return matchingFixtureCatalog().filter(
      (expert) =>
        (!slugs || slugs.includes(expert.slug)) && (!category || expert.category === category),
    );
  }
  if (!client)
    return experts
      .filter(
        (expert) =>
          (!slugs || slugs.includes(expert.slug)) && (!category || expert.category === category),
      )
      .map((expert) => ({ ...expert, services: [] }));
  await connection();
  const listing = client
    .from("catalog_experts")
    .select("*,services!inner(id,title,description,duration_minutes,price_vnd)")
    .eq("is_demo", true)
    .eq("services.active", true)
    .order("slug")
    .order("price_vnd", { referencedTable: "services" })
    .order("id", { referencedTable: "services" });
  if (slugs) listing.in("slug", slugs);
  if (category) listing.eq("category_slug", category);
  const { data, error } = await listing;
  if (error) throw new Error("Unable to load the public catalog.");
  const legacyOrder = new Map(experts.map((item, index) => [item.slug, index]));
  const colors = ["#dce6d1", "#d9e5e6", "#f3dce3", "#eadbc8", "#e4dbeb", "#e7e7ce"];

  return data
    .flatMap((row) => {
      const index = categories.findIndex(({ slug }) => slug === row.category_slug);
      const services = row.services;
      if (
        !row.id ||
        !row.slug ||
        !row.display_name ||
        !row.headline ||
        !row.bio ||
        !services.length ||
        index < 0
      )
        return [];
      return [
        {
          id: row.id,
          slug: row.slug,
          name: row.display_name,
          role: row.headline,
          bio: row.bio,
          category: categories[index].slug,
          tags: row.skills ?? [],
          experience: row.experience_years ?? undefined,
          services,
          price: services[0].price_vnd,
          color: colors[index],
          initials: row.display_name
            .split(/\s+/)
            .slice(0, 2)
            .map((word) => word[0])
            .join(""),
        },
      ];
    })
    .sort(
      (a, b) =>
        (legacyOrder.get(a.slug) ?? Infinity) - (legacyOrder.get(b.slug) ?? Infinity) ||
        a.slug.localeCompare(b.slug),
    );
}

export const loadCatalog = cache((category?: CategorySlug) => readCatalog(undefined, category));
export const loadFeaturedExperts = () => readCatalog(["minh-anh", "thanh-vy", "quang-nam"]);
export const loadExpert = cache(async (slug: string) =>
  slug.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    ? (await readCatalog([slug]))[0]
    : undefined,
);

export async function loadAvailability(expertId?: string, days = 30): Promise<Slot[]> {
  const client = publicClient();
  if (!client || !expertId) return [];
  const { data, error } = await client
    .from("available_slots")
    .select("id,starts_at,ends_at,duration_minutes")
    .eq("expert_id", expertId)
    .lte("starts_at", new Date(Date.now() + days * 86_400_000).toISOString())
    .order("starts_at")
    .order("id");
  if (error) throw new Error("Unable to load sample availability.");
  return data.flatMap(({ id, starts_at, ends_at, duration_minutes }) =>
    id && starts_at && ends_at && duration_minutes
      ? [{ id, starts_at, ends_at, duration_minutes }]
      : [],
  );
}

export async function loadOpenDurations(days: number) {
  const open = await loadMatchingAvailability(days);
  return new Map([...open].map(([id, schedule]) => [id, new Set(schedule.keys())]));
}

export async function loadMatchingAvailability(days: number) {
  const client = publicClient();
  const durations = new Map<string, Map<number, string>>();
  if (!client) return durations;
  const { data, error } = await client
    .from("catalog_open_durations")
    .select("expert_id,duration_minutes,first_open")
    .lte("first_open", new Date(Date.now() + days * 86_400_000).toISOString());
  if (error) throw new Error("Unable to filter by availability.");
  for (const { expert_id, duration_minutes, first_open } of data) {
    if (!expert_id || !duration_minutes || !first_open) continue;
    const schedule = durations.get(expert_id) ?? new Map<number, string>();
    schedule.set(duration_minutes, first_open);
    durations.set(expert_id, schedule);
  }
  return durations;
}

export async function loadReviews(expertId?: string) {
  const client = publicClient();
  if (!client || !expertId) return [];
  const { data, error } = await client
    .from("reviews")
    .select("id,rating,body")
    .eq("expert_id", expertId)
    .order("created_at", { ascending: false })
    .limit(8);
  if (error) throw new Error("Unable to load public reviews.");
  return data;
}

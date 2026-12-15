import "server-only";
import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { cache } from "react";
import { categories, experts, type Expert } from "@/lib/experts";
import { supabaseConfig } from "./config";
import type { Database } from "./database.types";

type Service = Pick<
  Database["public"]["Tables"]["services"]["Row"],
  "id" | "title" | "description" | "duration_minutes" | "price_vnd"
>;
type Slot = Pick<Database["public"]["Tables"]["slots"]["Row"], "id" | "starts_at" | "ends_at">;
export type CatalogExpert = Expert & { id?: string; experience?: number; services: Service[] };

function publicClient() {
  const config = supabaseConfig();
  return (
    config &&
    createClient<Database>(config.url, config.key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
  );
}

export const loadCatalog = cache(async (): Promise<CatalogExpert[]> => {
  const client = publicClient();
  if (!client) return experts.map((expert) => ({ ...expert, services: [] }));
  await connection();
  const [expertResult, serviceResult] = await Promise.all([
    client.from("catalog_experts").select("*").eq("is_demo", true).order("slug"),
    client
      .from("services")
      .select("id,expert_id,title,description,duration_minutes,price_vnd")
      .eq("active", true)
      .order("price_vnd")
      .order("id"),
  ]);
  if (expertResult.error || serviceResult.error)
    throw new Error("Unable to load the public catalog.");
  const grouped = Map.groupBy(serviceResult.data, (service) => service.expert_id);
  const legacyOrder = new Map(experts.map((item, index) => [item.slug, index]));
  const colors = ["#dce6d1", "#d9e5e6", "#f3dce3", "#eadbc8", "#e4dbeb", "#e7e7ce"];

  return expertResult.data
    .flatMap((row) => {
      const index = categories.findIndex(({ slug }) => slug === row.category_slug);
      const services = grouped.get(row.id ?? "") ?? [];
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
});

export async function loadAvailability(expertId?: string): Promise<Slot[]> {
  const client = publicClient();
  if (!client || !expertId) return [];
  const { data, error } = await client
    .from("slots")
    .select("id,starts_at,ends_at")
    .eq("expert_id", expertId)
    .eq("active", true)
    .order("starts_at")
    .limit(5);
  if (error) throw new Error("Unable to load sample availability.");
  return data;
}

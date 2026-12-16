import type { MetadataRoute } from "next";
import { allowIndexing, alternateLanguages, canonicalUrl } from "@/lib/seo";
import { loadCatalog } from "@/lib/supabase/catalog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!allowIndexing()) return [];
  const profiles = await loadCatalog();
  const paths = ["/", "/experts", "/demo", ...profiles.map(({ slug }) => `/experts/${slug}`)];
  return paths.flatMap((path) =>
    (["vi", "en"] as const).map((language) => ({
      url: canonicalUrl(path, language),
      alternates: { languages: alternateLanguages(path) },
    })),
  );
}

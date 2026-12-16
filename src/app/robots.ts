import type { MetadataRoute } from "next";
import { allowIndexing, canonicalUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  if (!allowIndexing()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: canonicalUrl("/sitemap.xml", "vi"),
  };
}

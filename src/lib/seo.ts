import "server-only";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { getI18n } from "./i18n-server";
import { localPath, pathHeader, type Language } from "./i18n";
import { localizedProfile } from "./catalog-language";
import { loadExpert } from "./supabase/catalog";

const origin = "https://experthub-three.vercel.app";

export const allowIndexing = () =>
  process.env.VERCEL_ENV === "production" && process.env.EXPERTHUB_ISOLATED_PREVIEW !== "true";

export function canonicalUrl(path: string, language: Language) {
  return new URL(localPath(path, language), origin).href;
}

export function alternateLanguages(path: string) {
  return {
    vi: canonicalUrl(path, "vi"),
    en: canonicalUrl(path, "en"),
    "x-default": canonicalUrl(path, "vi"),
  };
}

export async function publicPage() {
  const [{ language, t }, request] = await Promise.all([getI18n(), headers()]);
  const path = request.get(pathHeader) ?? "/";
  const slug = /^\/experts\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path)?.[1];
  const expert = slug ? await loadExpert(slug) : undefined;
  const profile = expert && localizedProfile(expert, language);
  const searchable = path === "/" || path === "/experts" || path === "/demo" || Boolean(profile);
  const title = profile
    ? t("{name} — Hồ sơ chuyên gia hư cấu | ExpertHub", { name: profile.name })
    : path === "/experts"
      ? `${t("Khám phá chuyên gia hư cấu")} | ExpertHub`
      : path === "/demo"
        ? `${t("Thử đặt lịch mô phỏng")} | ExpertHub`
        : t("ExpertHub — Gặp đúng người, đi xa hơn");
  const description =
    profile?.bio ??
    t("Khám phá chuyên gia hư cấu và trải nghiệm đặt lịch tư vấn mô phỏng trên ExpertHub.");
  return { path, language, title, description, searchable };
}

export async function requestMetadata(): Promise<Metadata> {
  const { path, language, title, description, searchable } = await publicPage();
  const canIndex = searchable && allowIndexing();
  const canonical = canonicalUrl(path, language);
  const previewHost = process.env.VERCEL_URL;
  const imageOrigin =
    !canIndex && previewHost && /^[a-z0-9-]+\.vercel\.app$/.test(previewHost)
      ? `https://${previewHost}`
      : origin;
  const image = {
    url: new URL(`/brand/share-${language}.png`, imageOrigin),
    width: 1200,
    height: 630,
    alt: "ExpertHub",
  };
  return {
    title,
    description,
    robots: { index: canIndex, follow: canIndex },
    ...(searchable && {
      alternates: { canonical, languages: alternateLanguages(path) },
      openGraph: {
        type: "website",
        siteName: "ExpertHub",
        url: canonical,
        title,
        description,
        images: [image],
        locale: language === "vi" ? "vi_VN" : "en_US",
        alternateLocale: language === "vi" ? "en_US" : "vi_VN",
      },
      twitter: { card: "summary_large_image", title, description, images: [image.url] },
    }),
  };
}

export async function structuredData() {
  const { path, language, title, description, searchable } = await publicPage();
  if (!searchable) return;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": path === "/" ? "WebSite" : path === "/experts" ? "CollectionPage" : "WebPage",
    name: title,
    url: canonicalUrl(path, language),
    inLanguage: language,
    description,
  }).replace(/</g, "\\u003c");
}

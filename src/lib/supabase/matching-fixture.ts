import "server-only";
import type { CatalogExpert } from "./catalog";
import fixture from "../../../fixtures/matching/v14-catalog.json";

export function matchingFixtureEnabled() {
  return (
    process.env.EXPERTHUB_ISOLATED_PREVIEW === "true" &&
    process.env.EXPERTHUB_MATCHING_FIXTURES === "true" &&
    process.env.VERCEL_ENV !== "production"
  );
}

export function matchingFixtureCatalog(): CatalogExpert[] {
  const colors = ["#dce6d1", "#d9e5e6", "#f3dce3", "#eadbc8", "#e4dbeb", "#e7e7ce"];
  return fixture.experts.map(({ years, ...row }, index) => ({
    ...row,
    category: row.category as CatalogExpert["category"],
    experience: years,
    color: "color" in row ? String(row.color) : colors[index % colors.length],
    initials:
      "initials" in row
        ? String(row.initials)
        : row.name
            .split(" ")
            .slice(0, 2)
            .map((word) => word[0])
            .join(""),
    services: [30, 60].map((duration) => ({
      id: `${row.slug}-${duration}`,
      title: duration === 30 ? "Trao đổi định hướng" : "Góp ý chuyên sâu",
      duration_minutes: duration,
      description:
        duration === 30
          ? "Xác định mục tiêu và bước thực hành đầu tiên."
          : "Xem ví dụ của bạn và xây dựng kế hoạch hành động.",
      price_vnd: row.price + (duration === 60 ? 180000 : 0),
    })),
  }));
}

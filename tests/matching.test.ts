import { expect, it } from "vitest";
import { experts } from "../src/lib/experts";
import { eligibleMatches, rankMatches, scoreMatches } from "../src/lib/matching";
import type { CatalogExpert } from "../src/lib/supabase/catalog";

const profiles: CatalogExpert[] = experts.slice(0, 2).map((expert) => ({
  ...expert,
  id: expert.slug,
  services: [
    { id: "short", title: "Định hướng", description: "", duration_minutes: 30, price_vnd: 450000 },
    { id: "long", title: "Chuyên sâu", description: "", duration_minutes: 60, price_vnd: 650000 },
  ],
}));
const slots = new Map(profiles.map(({ slug }) => [slug, new Set([30])]));

it("matches Vietnamese keywords with reasons based on tags", () => {
  const result = rankMatches(scoreMatches("Tôi muốn học Python để phan tich du lieu", profiles));
  expect(result[0].expert.slug).toBe("minh-anh");
  expect(result[0].tags).toContain("Python");
});

it("returns no results for irrelevant text or conflicting hard filters", () => {
  expect(rankMatches(scoreMatches("tỉ số bóng đá", profiles))).toEqual([]);
  expect(eligibleMatches(profiles, { duration: 60, maxPrice: 500000 }, slots)).toEqual([]);
  expect(eligibleMatches(profiles, { category: "marketing" }, slots)).toEqual([]);
});

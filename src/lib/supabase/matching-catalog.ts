import "server-only";
import { loadCatalog, loadMatchingAvailability } from "./catalog";
import { supabaseConfig } from "./config";
import fixture from "../../../fixtures/matching/v14-catalog.json";
import { matchingFixtureCatalog, matchingFixtureEnabled } from "./matching-fixture";
import type { CategorySlug } from "@/lib/experts";
export { matchingFixtureEnabled } from "./matching-fixture";

export const hostedMatchingEnabled = () => process.env.EXPERTHUB_HOSTED_SEMANTIC === "true";

export async function matchingCatalog(days: number, category?: CategorySlug) {
  const preview = matchingFixtureEnabled();
  if (preview) {
    const experts = matchingFixtureCatalog().filter(
      (expert) => !category || expert.category === category,
    );
    const schedule = new Map<number, string>();
    const day = new Date();
    day.setUTCHours(2, 0, 0, 0);
    for (const [offset, duration] of fixture.schedule) {
      if (offset <= days && !schedule.has(duration)) {
        schedule.set(duration, new Date(+day + offset * 86_400_000).toISOString());
      }
    }
    return { experts, open: new Map(experts.map(({ slug }) => [slug, schedule])), preview };
  }
  const [experts, open] = await Promise.all([
    loadCatalog(category),
    supabaseConfig() ? loadMatchingAvailability(days) : new Map<string, Map<number, string>>(),
  ]);
  return { experts, open, preview };
}

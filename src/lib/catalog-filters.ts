import { filterExperts, normalize, type Filters } from "./filter.ts";
import type { CatalogExpert } from "./supabase/catalog";

export function filterCatalog(
  experts: CatalogExpert[],
  filters: Filters & { duration?: number; skill?: string },
  availability?: Map<string, Set<number>>,
) {
  const skill = normalize(filters.skill?.trim() ?? "");
  const matching = experts.flatMap((expert) => {
    if (skill && !expert.tags.some((tag) => normalize(tag).includes(skill))) return [];
    if (!expert.services.length) return filters.duration || availability ? [] : [expert];
    const openDurations = expert.id ? availability?.get(expert.id) : undefined;
    const services = expert.services.filter(
      (service) =>
        (!filters.duration || service.duration_minutes === filters.duration) &&
        (!filters.maxPrice || service.price_vnd <= filters.maxPrice) &&
        (!availability || openDurations?.has(service.duration_minutes)),
    );
    return services.length ? [{ ...expert, services, price: services[0].price_vnd }] : [];
  });
  return filterExperts(filters, matching);
}

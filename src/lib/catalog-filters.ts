import { filterExperts, normalize, type Filters } from "./filter.ts";
import type { CatalogExpert } from "./supabase/catalog";
import { localizedProfile } from "./catalog-language.ts";
import type { Language } from "./i18n.ts";

export function filterCatalog(
  experts: CatalogExpert[],
  filters: Filters & { duration?: number; skill?: string },
  availability?: Map<string, Set<number>>,
  language: Language = "vi",
) {
  const skill = normalize(filters.skill?.trim() ?? "");
  const matching = experts.flatMap((expert) => {
    const knownSkills =
      language === "en"
        ? [...expert.tags, ...localizedProfile(expert, language).tags]
        : expert.tags;
    if (skill && !knownSkills.some((tag) => normalize(tag).includes(skill))) return [];
    if (!expert.services.length) return filters.duration || availability ? [] : [expert];
    const openDurations = availability?.get(expert.id ?? expert.slug);
    const services = expert.services.filter(
      (service) =>
        (!filters.duration || service.duration_minutes === filters.duration) &&
        (!filters.maxPrice || service.price_vnd <= filters.maxPrice) &&
        (!availability || openDurations?.has(service.duration_minutes)),
    );
    return services.length ? [{ ...expert, services, price: services[0].price_vnd }] : [];
  });
  if (language !== "en" || !filters.query) return filterExperts(filters, matching);
  const english = new Set(
    filterExperts(
      filters,
      matching.map((expert) => localizedProfile(expert, language)),
    ).map(({ slug }) => slug),
  );
  const original = new Set(filterExperts(filters, matching).map(({ slug }) => slug));
  return filterExperts(
    { ...filters, query: undefined },
    matching.filter(({ slug }) => english.has(slug) || original.has(slug)),
  );
}

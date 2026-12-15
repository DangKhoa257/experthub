import { experts, type CategorySlug, type Expert } from "./experts.ts";

export type Sort = "default" | "low" | "high";
export type Filters = {
  query?: string;
  category?: CategorySlug | "";
  sort?: Sort;
  maxPrice?: number;
};
export const normalize = (value: string) =>
  value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

export function filterExperts<T extends Expert = Expert>(filters: Filters, source: T[]): T[];
export function filterExperts(filters: Filters): Expert[];
export function filterExperts(filters: Filters, source: Expert[] = experts): Expert[] {
  const terms = normalize(filters.query?.trim() ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const rows = source.filter((expert) => {
    if (filters.category && expert.category !== filters.category) return false;
    if (filters.maxPrice && expert.price > filters.maxPrice) return false;
    const haystack = normalize(
      [expert.name, expert.role, expert.category, ...expert.tags, expert.bio].join(" "),
    );
    return terms.every((term) => haystack.includes(term));
  });
  if (filters.sort === "low")
    return rows.sort((a, b) => a.price - b.price || a.slug.localeCompare(b.slug));
  if (filters.sort === "high")
    return rows.sort((a, b) => b.price - a.price || a.slug.localeCompare(b.slug));
  return rows;
}

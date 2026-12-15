import { normalize, type Filters } from "./filter.ts";
import { filterCatalog } from "./catalog-filters.ts";
import type { CatalogExpert } from "./supabase/catalog";

const stop = new Set(
  "toi minh ban can muon ve va cho voi mot cua de co theo dang tu trong nhung lam nho hay giup duoc nao cac nhu the la khong biet dau tim chuyen gia tu van ho tro cach nguoi dang hoac".split(
    " ",
  ),
);
const tokens = (value: string) => [
  ...new Set(
    (normalize(value).match(/[a-z0-9]+/g) ?? []).filter(
      (word) => word.length > 1 && !stop.has(word),
    ),
  ),
];

export const matchText = (expert: Pick<CatalogExpert, "role" | "tags" | "bio">) =>
  [expert.role, expert.tags.join(", "), expert.bio].join(". ");

export function eligibleMatches(
  experts: CatalogExpert[],
  filters: Filters & { duration?: number; skill?: string },
  slots: Map<string, Set<number>>,
) {
  return filterCatalog(experts, { ...filters, query: undefined, sort: "default" }, slots);
}

export type Match = { expert: CatalogExpert; tags: string[]; lexical: number };

export function scoreMatches(query: string, eligible: CatalogExpert[]): Match[] {
  const terms = tokens(query);
  if (!terms.length) return [];
  const fields = eligible.map((expert) => ({
    expert,
    fields: [expert.name, expert.role, ...expert.tags].map((text) => new Set(tokens(text))),
    body: new Set(tokens(expert.bio)),
  }));
  const counts = terms.map(
    (term) =>
      fields.filter((row) => row.body.has(term) || row.fields.some((field) => field.has(term)))
        .length,
  );
  return fields.flatMap(({ expert, fields, body }) => {
    const lexical = terms.reduce((total, term, index) => {
      const weight = Math.log(1 + (eligible.length + 1) / (counts[index] + 1));
      const signal = fields.some((field) => field.has(term)) ? 1 : body.has(term) ? 0.25 : 0;
      return total + weight * signal;
    }, 0);
    return [
      {
        expert,
        lexical,
        tags: expert.tags.filter((tag) => tokens(tag).some((term) => terms.includes(term))),
      },
    ];
  });
}

export function rankMatches(
  rows: Match[],
  semantic?: ReadonlyMap<string, number>,
  weight = 0,
  threshold = 0.78,
): Match[] {
  const peak = Math.max(1, ...rows.map(({ lexical }) => lexical));
  return rows
    .flatMap((row) => {
      const cosine = semantic?.get(row.expert.slug);
      if (row.lexical === 0 && (cosine === undefined || cosine < threshold)) return [];
      return [{ ...row, score: ((1 - weight) * row.lexical) / peak + weight * (cosine ?? 0) }];
    })
    .sort((a, b) => b.score - a.score || (a.expert.slug < b.expert.slug ? -1 : 1))
    .slice(0, 5);
}

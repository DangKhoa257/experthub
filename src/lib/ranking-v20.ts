import { normalize } from "./filter.ts";
import { rankHosted } from "./hosted-ranking.ts";
import { scoreLocalizedMatches, type Match } from "./matching.ts";
import type { Language } from "./i18n.ts";
import type { CatalogExpert } from "./supabase/catalog";

const aliases = [
  [/\b(resume|ho so xin viec)\b/, "CV"],
  [/\b(career pivot|career transition|chuyen nghe)\b/, "chuyen nganh career change"],
  [/\b(ci\/cd|build pipelines?)\b/, "DevOps"],
  [/\b(keyboard navigation|ban phim)\b/, "kha nang tiep can accessibility"],
  [/\b(tai trang|page load|component performance)\b/, "hieu nang web web performance"],
  [/\b(data cleaning|dependable checks|kiem tra du lieu)\b/, "chat luong du lieu data quality"],
  [/\b(ban tin|newsletters?)\b/, "email marketing"],
  [/\b(design tokens|shared components|bo component)\b/, "Design System"],
  [
    /\b(chuyen nghiep de thuong luong|tu van muc luong|thuong luong muc luong)\b/,
    "thuong luong negotiation",
  ],
] as const;

export function scoreWithAliases(query: string, eligible: CatalogExpert[], language: Language) {
  const normalized = normalize(query);
  const expanded = aliases.filter(([phrase]) => phrase.test(normalized)).map(([, term]) => term);
  return scoreLocalizedMatches([query, ...expanded].join(" "), eligible, language);
}

export function evidenceFusion(
  rows: Match[],
  semantic: ReadonlyMap<string, number>,
  floor: number,
  weakFloor: number,
) {
  const gated = rows.filter((row) => {
    const cosine = semantic.get(row.expert.slug);
    return cosine !== undefined && cosine >= (row.hasEvidence ? floor : weakFloor);
  });
  const semanticRank = new Map(
    [...gated]
      .sort((a, b) => semantic.get(b.expert.slug)! - semantic.get(a.expert.slug)!)
      .map((row, index) => [row.expert.slug, index + 1]),
  );
  return gated
    .sort((a, b) => b.lexical - a.lexical)
    .map((row, index) => ({
      row,
      score:
        1 / (8 + semanticRank.get(row.expert.slug)!) +
        (row.hasEvidence ? 0.65 / (8 + index + 1) : 0),
    }))
    .sort((a, b) => b.score - a.score || a.row.expert.slug.localeCompare(b.row.expert.slug))
    .slice(0, 5)
    .map(({ row }) => row);
}

export const alternatives = {
  baseline: (rows: Match[], scores: ReadonlyMap<string, number>) => rankHosted(rows, scores),
  balanced: (rows: Match[], scores: ReadonlyMap<string, number>) =>
    rankHosted(rows, scores, { weight: 0.8, floor: 0.8, weakFloor: 0.84 }),
  evidence: (rows: Match[], scores: ReadonlyMap<string, number>) =>
    evidenceFusion(rows, scores, 0.8, 0.84),
  strict: (rows: Match[], scores: ReadonlyMap<string, number>) =>
    evidenceFusion(rows, scores, 0.82, 0.85),
};

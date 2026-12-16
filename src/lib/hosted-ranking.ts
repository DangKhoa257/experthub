import type { Match } from "./matching.ts";

export type RankSettings = { weight: number; floor: number; weakFloor: number };

export const hostedSettings: RankSettings = { weight: 0.6, floor: 0.82, weakFloor: 0.83 };

export function rankHosted(
  rows: Match[],
  scores: ReadonlyMap<string, number>,
  settings = hostedSettings,
) {
  const peak = Math.max(1, ...rows.map(({ lexical }) => lexical));
  return rows
    .flatMap((row) => {
      const cosine = scores.get(row.expert.slug);
      if (
        cosine === undefined ||
        cosine < (row.hasEvidence ? settings.floor : settings.weakFloor)
      ) {
        return [];
      }
      return [
        { row, score: settings.weight * cosine + ((1 - settings.weight) * row.lexical) / peak },
      ];
    })
    .sort((a, b) => b.score - a.score || a.row.expert.slug.localeCompare(b.row.expert.slug))
    .slice(0, 5)
    .map(({ row }) => row);
}

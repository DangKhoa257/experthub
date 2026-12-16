import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { rows, seedSchedule } from "./generate-seed.mjs";
import { alternatives, scoreWithAliases } from "../src/lib/ranking-v20.ts";
import { eligibleMatches, rankMatches, scoreLocalizedMatches } from "../src/lib/matching.ts";
import { cosineDot, loadNativeEmbedder } from "../src/lib/e5-engine.ts";

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../fixtures/matching/${name}.json`, import.meta.url)));
const benchmark = { ...read("v20-queries"), confirmationVi: read("v20-confirm-vi") };
const corpus = rows.map((expert) => ({
  ...expert,
  services: [30, 60].map((duration) => ({
    duration_minutes: duration,
    price_vnd: expert.price + (duration === 60 ? 180000 : 0),
  })),
}));
const vectors = Object.fromEntries(
  [
    ["vi", "v14-index"],
    ["en", "v15-index-en"],
  ].map(([lang, path]) => [
    lang,
    new Map(
      Object.entries(read(path).entries).map(([slug, { vector }]) => {
        const bytes = Buffer.from(vector, "base64");
        return [slug, Array.from({ length: 384 }, (_, offset) => bytes.readFloatLE(offset * 4))];
      }),
    ),
  ]),
);
assert.equal(
  new Set(
    Object.values(benchmark)
      .flat()
      .map(([, query]) => query),
  ).size,
  Object.values(benchmark).flat().length,
);
const t0 = performance.now();
const embed = await loadNativeEmbedder();
const coldLoadMs = performance.now() - t0;
const policies = {
  keyword: (rows) => rankMatches(rows),
  v15: alternatives.baseline,
  aliases: (rows, scores, expanded) => alternatives.baseline(expanded, scores),
  balanced: (rows, scores, expanded) => alternatives.balanced(expanded, scores),
  fused: (rows, scores, expanded) => alternatives.evidence(expanded, scores),
  strict: (rows, scores, expanded) => alternatives.strict(expanded, scores),
};
const results = {};
for (const [split, cases] of Object.entries(benchmark)) {
  results[split] = [];
  for (const [lang, query, filters, relevance] of cases) {
    const allowedDurations = new Set(
      seedSchedule.filter(([day]) => day <= (filters.days ?? 30)).map(([, duration]) => duration),
    );
    const slots = new Map(corpus.map(({ slug }) => [slug, allowedDurations]));
    const eligible = eligibleMatches(corpus, filters, slots, lang);
    assert.ok(
      Object.keys(relevance).every((slug) => eligible.some((expert) => expert.slug === slug)),
      query,
    );
    const start = performance.now();
    const scored = scoreLocalizedMatches(query, eligible, lang);
    const keywordMs = performance.now() - start;
    const vector = eligible.length ? await embed(query, "query") : null;
    const scores = new Map(
      eligible.map(({ slug }) => [slug, cosineDot(vector, vectors[lang].get(slug))]),
    );
    const inferenceMs = performance.now() - start - keywordMs;
    const expansionStart = performance.now();
    const expanded = scoreWithAliases(query, eligible, lang);
    const expansionMs = performance.now() - expansionStart;
    const runs = Object.fromEntries(
      Object.entries(policies).map(([key, rank]) => {
        const rankStart = performance.now();
        const matches = rank(scored, scores, expanded);
        const latencyMs =
          performance.now() -
          rankStart +
          keywordMs +
          (key === "keyword" ? 0 : inferenceMs) +
          (key === "v15" || key === "keyword" ? 0 : expansionMs);
        const slugs = matches.map(({ expert }) => expert.slug);
        const violations = matches.filter(({ expert }) => {
          if (filters.category && expert.category !== filters.category) return true;
          return expert.services.some(
            (service) =>
              !allowedDurations.has(service.duration_minutes) ||
              (filters.duration && filters.duration !== service.duration_minutes) ||
              (filters.maxPrice && service.price_vnd > filters.maxPrice),
          );
        }).length;
        return [key, { slugs, violations, latencyMs }];
      }),
    );
    results[split].push({ lang, query, filters, relevance, eligible: eligible.length, runs });
  }
}

const round = (number) => Number(number.toFixed(4));
const dcg = (labels) =>
  labels.reduce((sum, grade, index) => sum + (2 ** grade - 1) / Math.log2(index + 2), 0);

function summarize(cases, key) {
  const positives = cases.filter(({ relevance }) => Object.keys(relevance).length > 0);
  const negatives = cases.filter(({ relevance }) => !Object.keys(relevance).length);
  const rows = positives.map(({ runs, relevance }) => {
    const observed = runs[key].slugs.map((slug) => relevance[slug] ?? 0);
    const first = observed.findIndex(Boolean);
    return {
      recall: observed.filter(Boolean).length / Object.keys(relevance).length,
      mrr: first === -1 ? 0 : 1 / (first + 1),
      ndcg:
        dcg(observed) /
        dcg(
          Object.values(relevance)
            .sort((a, b) => b - a)
            .slice(0, 5),
        ),
    };
  });
  const average = (metric) => round(rows.reduce((sum, row) => sum + row[metric], 0) / rows.length);
  const latencies = cases.map(({ runs }) => runs[key].latencyMs).sort((a, b) => a - b);
  const percentile = (p) => round(latencies[Math.ceil(p * latencies.length) - 1]);
  return {
    positiveCount: positives.length,
    negativeCount: negatives.length,
    recallAt5: average("recall"),
    mrrAt5: average("mrr"),
    ndcgAt5: average("ndcg"),
    falsePositives: negatives.filter(({ runs }) => runs[key].slugs.length).length,
    violations: cases.reduce((sum, { runs }) => sum + runs[key].violations, 0),
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
  };
}
const summaries = Object.fromEntries(
  Object.entries(results).map(([split, cases]) => [
    split,
    Object.fromEntries(Object.keys(policies).map((key) => [key, summarize(cases, key)])),
  ]),
);
const baseline = summaries.tuning.v15;
const selectedOnTuning = Object.entries(summaries.tuning)
  .filter(
    ([key, trial]) =>
      key !== "keyword" &&
      trial.violations === 0 &&
      trial.falsePositives <= baseline.falsePositives,
  )
  .sort(
    (a, b) =>
      b[1].ndcgAt5 - a[1].ndcgAt5 ||
      b[1].recallAt5 - a[1].recallAt5 ||
      a[1].falsePositives - b[1].falsePositives,
  )[0][0];
const held = summaries.heldOut;
const accepted =
  selectedOnTuning !== "v15" &&
  held[selectedOnTuning].falsePositives <= held.v15.falsePositives &&
  held[selectedOnTuning].violations === 0 &&
  held[selectedOnTuning].ndcgAt5 > held.v15.ndcgAt5 &&
  held[selectedOnTuning].recallAt5 >= held.v15.recallAt5;
const confirmation = summaries.confirmationVi;
const heldVi = results.heldOut.filter((row) => row.lang === "vi");
const heldViBaseline = summarize(heldVi, "v15");
const heldViSelected = summarize(heldVi, selectedOnTuning);
const confirmedVi =
  accepted &&
  heldViSelected.ndcgAt5 > heldViBaseline.ndcgAt5 &&
  confirmation[selectedOnTuning].falsePositives <= confirmation.v15.falsePositives &&
  confirmation[selectedOnTuning].violations === 0 &&
  confirmation[selectedOnTuning].ndcgAt5 > confirmation.v15.ndcgAt5 &&
  confirmation[selectedOnTuning].recallAt5 >= confirmation.v15.recallAt5;
const report = {
  runtime: {
    node: process.version,
    platform: process.platform,
    coldLoadMs: round(coldLoadMs),
    peakRssMiB: round(process.resourceUsage().maxRSS / 1024),
  },
  selectedOnTuning,
  accepted,
  confirmedVi,
  summaries,
  byLanguage: Object.fromEntries(
    ["vi", "en"].map((lang) => [
      lang,
      Object.fromEntries(
        ["keyword", "v15", selectedOnTuning].map((key) => [
          key,
          summarize(
            results.heldOut.filter((row) => row.lang === lang),
            key,
          ),
        ]),
      ),
    ]),
  ),
  results,
};
const path = process.argv[2] ?? ".matching-local/v20-results.json";
writeFileSync(path, JSON.stringify(report, null, 2) + "\n");
console.log(
  JSON.stringify(
    { selectedOnTuning, accepted, confirmedVi, summaries, byLanguage: report.byLanguage },
    null,
    2,
  ),
);

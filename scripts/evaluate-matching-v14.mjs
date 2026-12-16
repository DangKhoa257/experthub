import { readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import os from "node:os";
import { rows, seedSchedule } from "./generate-seed.mjs";
import { loadEmbedder } from "./matching-model.mjs";
import { cosineDot, loadNativeEmbedder } from "../src/lib/e5-engine.ts";
import { hostedSettings, rankHosted } from "../src/lib/hosted-ranking.ts";
import { eligibleMatches, matchText, rankMatches, scoreMatches } from "../src/lib/matching.ts";
import { modelVersion } from "../src/lib/matching-model.ts";

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../fixtures/matching/${name}.json`, import.meta.url)));
const fixture = read("v14-queries");
const index = read("v14-index");
if (index.model !== modelVersion) throw new Error("Index does not use the evaluation model.");
const corpus = rows.map((expert) => ({
  ...expert,
  id: expert.slug,
  services: [30, 60].map((duration) => ({
    duration_minutes: duration,
    price_vnd: expert.price + (duration === 60 ? 180000 : 0),
  })),
}));
const vectors = new Map(
  Object.entries(index.entries).map(([slug, { vector }]) => {
    const bytes = Buffer.from(vector, "base64");
    return [slug, Array.from({ length: 384 }, (_, i) => bytes.readFloatLE(i * 4))];
  }),
);
const round = (number) => Number(number.toFixed(4));
const peakRss = () => process.resourceUsage().maxRSS / 1024;
const init = performance.now();
const embed = await loadNativeEmbedder();
const nativeLoadMs = performance.now() - init;
let firstNativeMs;
const cases = {};
for (const [name, caseset] of Object.entries(fixture)) {
  cases[name] = [];
  for (const [query, filters, labels] of caseset) {
    const started = performance.now();
    const slots = new Map(
      corpus.map(({ id }) => [
        id,
        new Set(
          seedSchedule
            .filter(([offset]) => offset <= (filters.days ?? 30))
            .map(([, duration]) => duration),
        ),
      ]),
    );
    const eligible = eligibleMatches(corpus, filters, slots);
    const scored = scoreMatches(query, eligible);
    const prepMs = performance.now() - started;
    if (
      Object.keys(labels).some((slug) => !eligible.some((candidate) => candidate.slug === slug))
    ) {
      throw new Error(`A positive label violates a hard constraint: ${query}`);
    }
    const inferStart = performance.now();
    const native = await embed(query, "query");
    const nativeScores = new Map(
      eligible.map(({ slug }) => [slug, cosineDot(native, vectors.get(slug))]),
    );
    const nativeMs = performance.now() - inferStart;
    firstNativeMs ??= nativeMs;
    cases[name].push({
      query,
      filters,
      labels,
      eligible,
      slots,
      scored,
      native,
      nativeScores,
      nativeMs,
      prepMs,
    });
  }
}
const nativePeakRssMiB = peakRss();
const legacyStart = performance.now();
const legacy = await loadEmbedder();
const legacyLoadMs = performance.now() - legacyStart;
const legacyVectors = new Map();
for (const expert of corpus)
  legacyVectors.set(expert.slug, await legacy(matchText(expert), "passage"));
let minQueryParity = 1;
let firstLegacyMs;
for (const item of Object.values(cases).flat()) {
  const start = performance.now();
  const vector = await legacy(item.query, "query");
  item.legacyScores = new Map(
    item.eligible.map(({ slug }) => [slug, cosineDot(vector, legacyVectors.get(slug))]),
  );
  item.legacyMs = performance.now() - start;
  minQueryParity = Math.min(minQueryParity, cosineDot(item.native, vector));
  firstLegacyMs ??= item.legacyMs;
}

function verifyConstraints(slug, { filters, slots }) {
  const expert = corpus.find((row) => row.slug === slug);
  return (
    expert &&
    (!filters.category || filters.category === expert.category) &&
    expert.services.some(
      ({ duration_minutes, price_vnd }) =>
        (!filters.duration || duration_minutes === filters.duration) &&
        (filters.maxPrice === undefined || price_vnd <= filters.maxPrice) &&
        slots.get(slug).has(duration_minutes),
    )
  );
}
const dcg = (grades) =>
  grades.reduce((sum, grade, i) => sum + (2 ** grade - 1) / Math.log2(i + 2), 0);
function evaluate(data, method, settings) {
  const records = data.map((item) => {
    const start = performance.now();
    const found =
      method === "keyword"
        ? rankMatches(item.scored)
        : method === "e5Legacy"
          ? rankMatches(item.scored, item.legacyScores, 0.25, 0.8)
          : method === "e5Cosine"
            ? rankMatches(
                item.scored.map((row) => ({ ...row, lexical: 0 })),
                item.legacyScores,
                1,
                0.8,
                false,
              )
            : rankHosted(item.scored, item.nativeScores, settings);
    const elapsed = performance.now() - start;
    const ranked = found.map(({ expert }) => expert.slug);
    const expected = Object.values(item.labels).sort((a, b) => b - a);
    const grades = ranked.map((slug) => item.labels[slug] ?? 0);
    const first = grades.findIndex(Boolean);
    const ms =
      item.prepMs +
      elapsed +
      (method === "keyword" ? 0 : method === "selected" ? item.nativeMs : item.legacyMs);
    return {
      query: item.query,
      filters: item.filters,
      labels: item.labels,
      ranked,
      eligible: item.eligible.length,
      recall: expected.length ? grades.filter(Boolean).length / expected.length : 0,
      mrr: first < 0 ? 0 : 1 / (first + 1),
      ndcg: expected.length ? dcg(grades) / dcg(expected.slice(0, 5)) : 0,
      negative: !expected.length,
      falsePositive: !expected.length && ranked.length > 0,
      violations: ranked.filter((slug) => !verifyConstraints(slug, item)).length,
      ms: round(ms),
    };
  });
  const positives = records.filter(({ negative }) => !negative);
  const average = (field) =>
    round(positives.reduce((sum, item) => sum + item[field], 0) / positives.length);
  const negatives = records.length - positives.length;
  const falsePositives = records.filter(({ falsePositive }) => falsePositive).length;
  const times = records.map(({ ms }) => ms).sort((a, b) => a - b);
  return {
    metrics: {
      recallAt5: average("recall"),
      mrrAt5: average("mrr"),
      ndcgAt5: average("ndcg"),
      falsePositives,
      negatives,
      falsePositiveRate: round(falsePositives / negatives),
      constraintViolations: records.reduce((sum, row) => sum + row.violations, 0),
      medianMs: times[Math.ceil(times.length / 2) - 1],
      p95Ms: times[Math.ceil(times.length * 0.95) - 1],
    },
    records,
  };
}
const trials = [0.6, 0.8, 1]
  .flatMap((weight) =>
    [0.73, 0.76, 0.79, 0.82].flatMap((floor) =>
      [0.8, 0.83, 0.86]
        .filter((weakFloor) => weakFloor >= floor)
        .map((weakFloor) => {
          const settings = { weight, floor, weakFloor };
          return { settings, metrics: evaluate(cases.tuning, "selected", settings).metrics };
        }),
    ),
  )
  .sort(
    (a, b) =>
      a.metrics.falsePositives - b.metrics.falsePositives ||
      b.metrics.recallAt5 - a.metrics.recallAt5 ||
      b.metrics.ndcgAt5 - a.metrics.ndcgAt5 ||
      a.settings.weight - b.settings.weight,
  );
const holdout = Object.fromEntries(
  ["keyword", "e5Legacy", "e5Cosine", "selected"].map((method) => [
    method,
    evaluate(cases.heldOut, method, hostedSettings),
  ]),
);
const report = {
  model: modelVersion,
  tuningSize: cases.tuning.length,
  heldOutSize: cases.heldOut.length,
  environment: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpu: os.cpus()[0]?.model,
    threads: 1,
  },
  native: {
    loadMs: round(nativeLoadMs),
    firstInferenceMs: round(firstNativeMs),
    peakRssMiB: round(nativePeakRssMiB),
  },
  legacy: {
    loadMs: round(legacyLoadMs),
    firstInferenceMs: round(firstLegacyMs),
    minQueryCosineWithNative: round(minQueryParity),
  },
  shippedSettings: hostedSettings,
  tuningWinner: trials[0].settings,
  trials,
  heldOut: holdout,
};
writeFileSync(
  new URL("../.matching-local/v14-results.json", import.meta.url),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    {
      ...report,
      trials: undefined,
      heldOut: Object.fromEntries(
        Object.entries(holdout).map(([name, { metrics }]) => [name, metrics]),
      ),
    },
    null,
    2,
  ),
);
if (
  minQueryParity < 0.999 ||
  Object.values(holdout).some(({ metrics }) => metrics.constraintViolations)
) {
  throw new Error("Model parity or constraint regression detected.");
}

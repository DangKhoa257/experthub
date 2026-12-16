import { readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import os from "node:os";
import { rows, seedSchedule } from "./generate-seed.mjs";
import { loadEmbedder, modelVersion } from "./matching-model.mjs";
import { eligibleMatches, matchText, rankMatches, scoreMatches } from "../src/lib/matching.ts";
import { filterCatalog } from "../src/lib/catalog-filters.ts";

const fixture = JSON.parse(
  readFileSync(new URL("../fixtures/matching/queries.json", import.meta.url)),
);
const release = JSON.parse(
  readFileSync(new URL("../fixtures/matching/release-queries.json", import.meta.url)),
);
const corpus = rows.map((expert) => ({
  ...expert,
  id: expert.slug,
  services: [30, 60].map((duration) => ({
    duration_minutes: duration,
    price_vnd: expert.price + (duration === 60 ? 180000 : 0),
  })),
}));
const availability = (days) =>
  new Map(
    corpus.map(({ id }) => [
      id,
      new Set(seedSchedule.filter(([day]) => day <= days).map(([, duration]) => duration)),
    ]),
  );
const round = (value) => Number(value.toFixed(4));
const percentile = (values, p) =>
  [...values].sort((a, b) => a - b)[Math.ceil(p * values.length) - 1];
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const rss = () => process.memoryUsage().rss / 1048576;
const start = performance.now();
const embed = await loadEmbedder();
const loadMs = performance.now() - start;
const vectors = new Map();
for (const expert of corpus) vectors.set(expert.slug, await embed(matchText(expert), "passage"));
const vectorFile = new URL("../.matching-local/expert-embeddings.json", import.meta.url);
writeFileSync(
  vectorFile,
  JSON.stringify({ model: modelVersion, vectors: Object.fromEntries(vectors) }),
);

async function prepare(set) {
  const cases = [];
  for (const [query, filters, labels] of set) {
    const slots = availability(filters.days ?? 30);
    const baselineStart = performance.now();
    const baseline = filterCatalog(corpus, { ...filters, query }, slots)
      .slice(0, 5)
      .map(({ slug }) => slug);
    const baselineMs = performance.now() - baselineStart;
    const lexicalStart = performance.now();
    const eligible = eligibleMatches(corpus, filters, slots);
    const scored = scoreMatches(query, eligible);
    const scoreMs = performance.now() - lexicalStart;
    const lexicalRankStart = performance.now();
    const lexical = rankMatches(scored).map(({ expert }) => expert.slug);
    const lexicalMs = scoreMs + performance.now() - lexicalRankStart;
    const previousRankStart = performance.now();
    const previousLexical = rankMatches(scored, undefined, 0, 0.8, false).map(
      ({ expert }) => expert.slug,
    );
    const previousLexicalMs = scoreMs + performance.now() - previousRankStart;
    for (const slug of Object.keys(labels)) {
      if (!eligible.some((expert) => expert.slug === slug))
        throw new Error(`Ineligible label ${slug}: ${query}`);
    }
    const semanticStart = performance.now();
    const vector = await embed(query, "query");
    const cosine = new Map(eligible.map(({ slug }) => [slug, dot(vector, vectors.get(slug))]));
    const semanticMs = performance.now() - semanticStart;
    cases.push({
      query,
      filters,
      labels,
      slots,
      scored,
      cosine,
      baseline,
      lexical,
      previousLexical,
      baselineMs,
      lexicalMs,
      previousLexicalMs,
      scoreMs,
      semanticMs,
    });
  }
  return cases;
}

function evaluate(cases, method, weight = 0, threshold = 0.78) {
  const results = cases.map((item) => {
    const start = performance.now();
    const { scored, cosine, labels, filters, slots } = item;
    const semantic = method === "semantic";
    const lexical = method === "lexical" || method === "previousLexical";
    const ranked =
      method === "baseline"
        ? item.baseline
        : lexical
          ? item[method]
          : rankMatches(
              semantic ? scored.map((row) => ({ ...row, lexical: 0, hasEvidence: false })) : scored,
              cosine,
              weight,
              threshold,
              method === "hybrid",
            ).map(({ expert }) => expert.slug);
    const ms =
      method === "baseline"
        ? item.baselineMs
        : lexical
          ? method === "lexical"
            ? item.lexicalMs
            : item.previousLexicalMs
          : item.scoreMs + item.semanticMs + performance.now() - start;
    const expected = Object.values(labels);
    const grades = ranked.map((slug) => labels[slug] ?? 0);
    const first = grades.findIndex((grade) => grade > 0);
    const dcg = (values) =>
      values.reduce((sum, grade, i) => sum + (2 ** grade - 1) / Math.log2(i + 2), 0);
    const violations = ranked.filter((slug) => {
      const expert = corpus.find((row) => row.slug === slug);
      return (
        (filters.category && filters.category !== expert.category) ||
        !expert.services.some(
          (service) =>
            (!filters.duration || filters.duration === service.duration_minutes) &&
            (!filters.maxPrice || filters.maxPrice >= service.price_vnd) &&
            slots.get(slug).has(service.duration_minutes),
        )
      );
    }).length;
    return {
      query: item.query,
      ranked,
      positive: expected.length > 0,
      recall: expected.length ? grades.filter(Boolean).length / expected.length : 0,
      mrr: first < 0 ? 0 : 1 / (first + 1),
      ndcg: expected.length ? dcg(grades) / dcg(expected.sort((a, b) => b - a).slice(0, 5)) : 0,
      falseMatch: Number(!expected.length && ranked.length > 0),
      violations,
      ms: round(ms),
    };
  });
  const positives = results.filter((x) => x.positive);
  const avg = (name) => round(positives.reduce((sum, x) => sum + x[name], 0) / positives.length);
  return {
    metrics: {
      recallAt5: avg("recall"),
      mrrAt5: avg("mrr"),
      ndcgAt5: avg("ndcg"),
      falseMatches: results.reduce((sum, x) => sum + x.falseMatch, 0),
      constraintViolations: results.reduce((sum, x) => sum + x.violations, 0),
      medianMs: round(
        percentile(
          results.map((x) => x.ms),
          0.5,
        ),
      ),
      p95Ms: round(
        percentile(
          results.map((x) => x.ms),
          0.95,
        ),
      ),
    },
    results,
  };
}

const tuning = await prepare(fixture.tuning);
const trials = [0.25, 0.5, 0.75].flatMap((weight) =>
  [0.75, 0.8, 0.85].map((threshold) => ({
    weight,
    threshold,
    metrics: evaluate(tuning, "hybrid", weight, threshold).metrics,
  })),
);
trials.sort(
  (a, b) =>
    a.metrics.falseMatches - b.metrics.falseMatches ||
    b.metrics.ndcgAt5 - a.metrics.ndcgAt5 ||
    a.weight - b.weight ||
    b.threshold - a.threshold,
);
const { weight, threshold } = trials[0];
const heldOut = await prepare(fixture.heldOut);
const releaseCases = await prepare(release.heldOut);
const result = {
  model: modelVersion,
  evaluatedAt: new Date().toISOString(),
  environment: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpu: os.cpus()[0]?.model,
    threads: 1,
  },
  loadMs: round(loadMs),
  endRssMiB: round(rss()),
  processPeakRssMiB: round(process.resourceUsage().maxRSS / 1024),
  corpusSize: corpus.length,
  tuningSize: tuning.length,
  heldOutSize: heldOut.length,
  selected: { weight, threshold },
  trials,
  heldOut: {
    baseline: evaluate(heldOut, "baseline"),
    lexical: evaluate(heldOut, "lexical"),
    semantic: evaluate(heldOut, "semantic", 1, threshold),
    hybrid: evaluate(heldOut, "hybrid", weight, threshold),
  },
  release: {
    previousLexical: evaluate(releaseCases, "previousLexical"),
    lexical: evaluate(releaseCases, "lexical"),
    previousHybrid: evaluate(releaseCases, "previousHybrid", 0.25, 0.8),
    hybrid: evaluate(releaseCases, "hybrid", 0.25, 0.8),
  },
};
writeFileSync(
  new URL("../.matching-local/release-results.json", import.meta.url),
  JSON.stringify(result, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    {
      ...result,
      trials: undefined,
      heldOut: Object.fromEntries(
        Object.entries(result.heldOut).map(([name, x]) => [name, x.metrics]),
      ),
      release: Object.fromEntries(
        Object.entries(result.release).map(([name, entry]) => [name, entry.metrics]),
      ),
    },
    null,
    2,
  ),
);

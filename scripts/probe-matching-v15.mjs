import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const endpoint = new URL("/api/matching", process.argv[2] ?? "http://localhost:3015");
const filters = { category: "data-ai", duration: "30", maxPrice: "450000", availability: "7" };
const vi = { ...filters, q: "SQL joins làm dashboard doanh thu đếm một đơn thành nhiều dòng" };
const en = {
  ...filters,
  q: "Practice analytical thinking and data storytelling with SQL dashboards",
  language: "en",
};

async function probe(input, extraHeaders = {}) {
  const started = performance.now();
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...extraHeaders },
    body: JSON.stringify(input),
  });
  const { cards = [], source } = await response.json();
  const elapsed = performance.now() - started;
  if (source === "semantic") {
    assert.ok(cards.length <= 5);
    for (const { expert, times } of cards) {
      assert.equal(expert.category, input.category);
      for (const service of expert.services) {
        assert.equal(service.duration_minutes, Number(input.duration));
        assert.ok(service.price_vnd <= Number(input.maxPrice));
        const slot = Date.parse(times[service.duration_minutes]);
        assert.ok(slot > Date.now() && slot < Date.now() + 7 * 86_400_000);
      }
    }
  }
  return {
    source,
    status: response.status,
    ms: Number(elapsed.toFixed(1)),
    timing: response.headers.get("server-timing"),
    ranked: cards.map(({ expert }) => expert.slug),
  };
}

const burst = await Promise.all(Array.from({ length: 4 }, () => probe(vi)));
const cold = burst.filter(({ timing }) => timing?.includes("model_cold"));
assert.ok(cold.length > 0, "Restart the app before measuring cold model initialization.");
assert.ok(cold[0].ranked.includes("bao-ngoc"));
assert.ok(
  burst.every(
    ({ status, source }) => status === 200 || ([429, 503].includes(status) && source === "keyword"),
  ),
);
const warm = [];
const design = {
  ...en,
  category: "thiet-ke",
  q: "I need feedback on a Figma prototype for a mobile booking flow",
};
const negative = { ...en, q: "Teach me how to bake crusty bread" };
for (const query of [vi, en, vi, design, en, negative]) {
  const result = await probe(query);
  assert.equal(result.source, "semantic");
  if (query === negative) assert.deepEqual(result.ranked, []);
  else assert.ok(result.ranked.includes(query === design ? "duc-phuc" : "bao-ngoc"));
  warm.push({ language: query.language ?? "vi", ...result });
}
const invalid = await probe({ ...vi, q: "x".repeat(301) });
assert.equal(invalid.status, 400);
const impossible = await probe({ ...vi, maxPrice: "1" });
assert.equal(impossible.source, "empty");
const limited = await probe(vi);
assert.equal(limited.status, 429);
assert.equal(limited.source, "keyword");
const crossSite = await probe(vi, { "Sec-Fetch-Site": "cross-site" });
assert.equal(crossSite.status, 403);

function percentiles(samples) {
  const sorted = samples.map(({ ms }) => ms).sort((a, b) => a - b);
  const nearestRank = (p) => sorted[Math.ceil(p * sorted.length) - 1];
  return { n: sorted.length, p50: nearestRank(0.5), p95: nearestRank(0.95) };
}

const report = {
  endpoint: endpoint.origin,
  node: process.version,
  cold,
  coldHttpMs: percentiles(cold),
  warm,
  warmHttpMs: percentiles(warm),
  burst,
  status: {
    invalid: invalid.status,
    impossible: impossible.status,
    limited: limited.status,
    crossSite: crossSite.status,
  },
};
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));

import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const base = new URL(process.argv[2] ?? "http://localhost:3014");
const sample = {
  q: "SQL joins làm dashboard doanh thu đếm một đơn thành nhiều dòng",
  category: "data-ai",
  duration: "30",
  maxPrice: "450000",
  availability: "7",
};

async function request(input) {
  const started = performance.now();
  const response = await fetch(new URL("/api/matching", base), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const { source, cards = [] } = await response.json();
  return {
    source,
    status: response.status,
    timeMs: Math.round((performance.now() - started) * 10) / 10,
    serverTiming: response.headers.get("server-timing"),
    cards,
  };
}
function assertSemantic(response) {
  assert.equal(response.source, "semantic");
  assert.ok(response.cards.length > 0 && response.cards.length <= 5);
  for (const card of response.cards) {
    assert.equal(card.expert.category, "data-ai");
    assert.ok(
      card.expert.services.every(
        (service) => service.duration_minutes === 30 && service.price_vnd <= 450000,
      ),
    );
    assert.ok(Date.parse(card.times["30"]) > Date.now());
    assert.ok(Date.parse(card.times["30"]) < Date.now() + 7 * 86400000);
  }
}
// Exercise contention while the first request is still loading the model.
// Warm requests can complete serially even when started together by the client.
const concurrent = await Promise.all(Array.from({ length: 4 }, () => request(sample)));
const cold = concurrent.find(({ serverTiming }) => serverTiming?.startsWith("model_cold"));
assert.ok(cold, "Use a fresh server process for the cold probe.");
assertSemantic(cold);
assert.ok(concurrent.some(({ source, status }) => source === "keyword" && status === 503));
const warm = [];
for (const input of [
  sample,
  sample,
  sample,
  sample,
  {
    q: "prototype tren figma de thu luong dat lich tren dien thoai",
    category: "thiet-ke",
    duration: "30",
    availability: "7",
    maxPrice: "400000",
  },
]) {
  const response = await request(input);
  if (input === sample) assertSemantic(response);
  else {
    assert.equal(response.source, "semantic");
    assert.ok(response.cards.some(({ expert }) => expert.slug === "duc-phuc"));
  }
  warm.push(response);
}
assert.equal((await request({ ...sample, q: "x".repeat(301) })).status, 400);
assert.equal((await request({ ...sample, maxPrice: "1" })).source, "empty");
assertSemantic(await request(sample));
assert.equal((await request(sample)).status, 429);

const prune = ({ cards, ...measurement }) => ({
  ...measurement,
  ranked: cards.map(({ expert }) => expert.slug),
});
const output = {
  url: base.origin,
  cold: prune(cold),
  warm: warm.map(prune),
  concurrent: concurrent.map(prune),
};
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(output, null, 2) + "\n");
console.log(JSON.stringify(output, null, 2));

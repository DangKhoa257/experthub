import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const file = process.argv[2];
assert.equal(file, "fixtures/matching/v15-index-en.json");
const saved = JSON.parse(execFileSync("git", ["show", `HEAD:${file}`], { encoding: "utf8" }));
const generated = JSON.parse(readFileSync(file, "utf8"));
assert.equal(generated.model, saved.model);
assert.deepEqual(Object.keys(generated.entries), Object.keys(saved.entries));
let minimum = 1;
for (const [slug, entry] of Object.entries(generated.entries)) {
  const reference = saved.entries[slug];
  assert.equal(entry.hash, reference.hash, slug);
  assert.equal(entry.translatedHash, reference.translatedHash, slug);
  const latest = Buffer.from(entry.vector, "base64");
  const previous = Buffer.from(reference.vector, "base64");
  assert.equal(latest.length, 384 * 4, slug);
  assert.equal(previous.length, latest.length, slug);
  let dot = 0;
  for (let offset = 0; offset < latest.length; offset += 4) {
    dot += latest.readFloatLE(offset) * previous.readFloatLE(offset);
  }
  // The INT8 CPU execution provider uses different kernels on Linux and Windows.
  assert.ok(dot >= 0.995 && dot < 1.00002, `${slug} vector parity: ${dot}`);
  minimum = Math.min(minimum, dot);
}
console.log(
  `${Object.keys(saved.entries).length} English fingerprints and vectors verified, minimum cosine ${minimum.toFixed(6)}.`,
);

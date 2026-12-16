import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { rows, seedSchedule } from "./generate-seed.mjs";
import { loadNativeEmbedder } from "../src/lib/e5-engine.ts";
import { modelVersion } from "../src/lib/matching-model.ts";
import { matchText } from "../src/lib/matching.ts";

const embed = await loadNativeEmbedder();
const entries = {};
for (const expert of rows) {
  const text = matchText(expert);
  const vector = await embed(text, "passage");
  const bytes = Buffer.alloc(vector.length * 4);
  vector.forEach((number, index) => bytes.writeFloatLE(number, index * 4));
  entries[expert.slug] = {
    hash: createHash("sha256").update(text).digest("hex"),
    vector: bytes.toString("base64"),
  };
}
const save = (name, content) =>
  writeFileSync(
    new URL(`../fixtures/matching/${name}.json`, import.meta.url),
    JSON.stringify(content, null, 2) + "\n",
  );
save("v14-index", { model: modelVersion, entries });
save("v14-catalog", { experts: rows, schedule: seedSchedule });

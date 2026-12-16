import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { rows, seedSchedule } from "./generate-seed.mjs";
import { loadNativeEmbedder } from "../src/lib/e5-engine.ts";
import { modelVersion } from "../src/lib/matching-model.ts";
import { matchText } from "../src/lib/matching.ts";
import { localizedProfile } from "../src/lib/catalog-language.ts";

const embed = await loadNativeEmbedder();
const english = process.argv.includes("--english");
const entries = {};
for (const expert of rows) {
  const text = matchText(expert);
  const indexedText = english ? matchText(localizedProfile(expert, "en")) : text;
  const vector = await embed(indexedText, "passage");
  const bytes = Buffer.alloc(vector.length * 4);
  vector.forEach((number, index) => bytes.writeFloatLE(number, index * 4));
  entries[expert.slug] = {
    hash: createHash("sha256").update(text).digest("hex"),
    ...(english ? { translatedHash: createHash("sha256").update(indexedText).digest("hex") } : {}),
    vector: bytes.toString("base64"),
  };
}
const save = (name, content) =>
  writeFileSync(
    new URL(`../fixtures/matching/${name}.json`, import.meta.url),
    JSON.stringify(content, null, 2) + "\n",
  );
if (english) {
  save("v15-index-en", { model: modelVersion, entries });
} else {
  save("v14-index", { model: modelVersion, entries });
  save("v14-catalog", { experts: rows, schedule: seedSchedule });
}

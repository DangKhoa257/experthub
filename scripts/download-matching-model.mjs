import { mkdir, rename, stat } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { modelId, modelRevision } from "./matching-model.mjs";

const base = fileURLToPath(new URL(`../.matching-local/models/${modelId}/`, import.meta.url));
if (process.argv.includes("--if-hosted") && process.env.EXPERTHUB_HOSTED_SEMANTIC !== "true") {
  process.exit(0);
}
async function verified(file, size, expected) {
  if ((await stat(file).catch(() => null))?.size !== size) return false;
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex") === expected;
}
for (const [path, [size, sha256]] of Object.entries({
  "onnx/model_quantized.onnx": [
    118308185,
    "f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193",
  ],
  "tokenizer.json": [17082730, "0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39"],
  "config.json": [658, "cb99455288675345e1a4f411438d5d0adbba5fbd3a67ea4fb03c015433b996c1"],
  "tokenizer_config.json": [
    443,
    "a1d6bc8734a6f635dc158508bef000f8e2e5a759c7d92f984b2c86e5ff53425b",
  ],
})) {
  const file = join(base, path);
  if (await verified(file, size, sha256)) continue;
  await mkdir(dirname(file), { recursive: true });
  const response = await fetch(
    `https://huggingface.co/${modelId}/resolve/${modelRevision}/${path}?download=true`,
    { signal: AbortSignal.timeout(180000) },
  );
  if (!response.ok || !response.body)
    throw new Error(`Unable to download ${path}: ${response.status}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(`${file}.partial`));
  if (!(await verified(`${file}.partial`, size, sha256)))
    throw new Error(`Unexpected SHA-256 or byte length for ${path}`);
  await rename(`${file}.partial`, file);
}

import { mkdir, rename, stat } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { modelId, modelRevision } from "./matching-model.mjs";

const base = fileURLToPath(new URL(`../.matching-local/models/${modelId}/`, import.meta.url));
for (const [path, size] of Object.entries({
  "onnx/model_quantized.onnx": 118308185,
  "tokenizer.json": 17082730,
  "config.json": 658,
  "tokenizer_config.json": 443,
})) {
  const file = join(base, path);
  if ((await stat(file).catch(() => null))?.size === size) continue;
  await mkdir(dirname(file), { recursive: true });
  const response = await fetch(
    `https://huggingface.co/${modelId}/resolve/${modelRevision}/${path}?download=true`,
    { signal: AbortSignal.timeout(180000) },
  );
  if (!response.ok || !response.body)
    throw new Error(`Unable to download ${path}: ${response.status}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(`${file}.partial`));
  if ((await stat(`${file}.partial`)).size !== size)
    throw new Error(`Unexpected byte length for ${path}`);
  await rename(`${file}.partial`, file);
}

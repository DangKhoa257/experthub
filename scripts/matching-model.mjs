import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

import { modelId, validVector } from "../src/lib/matching-model.ts";
export { modelId, modelRevision, modelVersion } from "../src/lib/matching-model.ts";

export async function loadEmbedder() {
  const require = createRequire(new URL("../.matching-local/package.json", import.meta.url));
  const { pipeline, env } = await import(
    pathToFileURL(require.resolve("@huggingface/transformers")).href
  );
  env.allowRemoteModels = false;
  env.localModelPath = fileURLToPath(new URL("../.matching-local/models/", import.meta.url));
  const engine = await pipeline("feature-extraction", modelId, {
    dtype: "q8",
    device: "cpu",
    session_options: { intraOpNumThreads: 1, interOpNumThreads: 1 },
  });
  return async (text, kind) => {
    const result = await engine(`${kind}: ${text}`, {
      pooling: "mean",
      normalize: true,
      truncation: true,
      max_length: 128,
    });
    const vector = [...result.data];
    if (!validVector(vector)) throw new Error("Unexpected E5 vector.");
    return vector;
  };
}

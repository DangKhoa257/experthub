import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const modelId = "Xenova/multilingual-e5-small";
export const modelRevision = "761b726dd34fb83930e26aab4e9ac3899aa1fa78";
export const modelVersion = `${modelId}@${modelRevision}:q8:v1`;

export async function loadEmbedder() {
  const require = createRequire(new URL("../.matching-local/package.json", import.meta.url));
  const { pipeline, env } = await import(require.resolve("@huggingface/transformers"));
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
    if (vector.length !== 384 || !vector.every(Number.isFinite))
      throw new Error("Unexpected E5 vector.");
    return vector;
  };
}

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Tokenizer } from "@huggingface/tokenizers";
import { InferenceSession, Tensor } from "onnxruntime-node";
import { modelId, validVector } from "./matching-model.ts";

export const e5Directory = join(".matching-local", "models", modelId);
export const e5Dimension = 384;

export async function loadNativeEmbedder(directory = e5Directory) {
  const native = InferenceSession.create(join(directory, "onnx", "model_quantized.onnx"), {
    executionProviders: ["cpu"],
    intraOpNumThreads: 1,
    interOpNumThreads: 1,
  });
  const config = Promise.all([
    readFile(join(directory, "tokenizer.json"), "utf8"),
    readFile(join(directory, "tokenizer_config.json"), "utf8"),
  ]).then(([json, options]) => new Tokenizer(JSON.parse(json), JSON.parse(options)));
  const [tokenizer, session] = await Promise.all([config, native]).catch(async (error: unknown) => {
    await native.then((loaded) => loaded.release()).catch(() => {});
    throw error;
  });
  return async (text: string, kind: "query" | "passage") => {
    const encoded = tokenizer.encode(`${kind}: ${text}`);
    const ids = encoded.ids.slice(0, 128);
    if (encoded.ids.length > ids.length) ids[ids.length - 1] = encoded.ids.at(-1)!;
    const shape = [1, ids.length];
    const input = (value: (index: number) => number) =>
      new Tensor(
        "int64",
        BigInt64Array.from(ids, (_, index) => BigInt(value(index))),
        shape,
      );
    const outputs = await session.run({
      input_ids: input((index) => ids[index]),
      attention_mask: input(() => 1),
      token_type_ids: input(() => 0),
    });
    const hidden = outputs.last_hidden_state?.data;
    if (!(hidden instanceof Float32Array) || hidden.length !== ids.length * e5Dimension) {
      throw new Error("Unexpected model output shape.");
    }
    const vector = Array.from({ length: e5Dimension }, (_, column) => {
      let sum = 0;
      for (let token = 0; token < ids.length; token++) sum += hidden[token * e5Dimension + column];
      return sum / ids.length;
    });
    const norm = Math.hypot(...vector);
    const unit = vector.map((component) => component / norm);
    if (!validVector(unit)) throw new Error("Unexpected model vector.");
    return unit;
  };
}

export function cosineDot(a: number[], b: number[]) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

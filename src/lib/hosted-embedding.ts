import "server-only";
import { createHash } from "node:crypto";
import { cosineDot, loadNativeEmbedder } from "./e5-engine";
import { modelVersion, validVector } from "./matching-model";
import { matchText } from "./matching";
import { localizedProfile } from "./catalog-language";
import type { Language } from "./i18n";
import type { CatalogExpert } from "./supabase/catalog";
import snapshot from "../../fixtures/matching/v14-index.json";
import englishSnapshot from "../../fixtures/matching/v15-index-en.json";

let engine: ReturnType<typeof loadNativeEmbedder> | undefined;
let busy = false;
let retryAfter = 0;
const decoded = new Map<string, number[]>();

const hashText = (text: string) => createHash("sha256").update(text).digest("hex");

export function hostedVectors(candidates: CatalogExpert[], language: Language) {
  const source = language === "en" ? englishSnapshot : snapshot;
  if (source.model !== modelVersion || candidates.length > 200) return null;
  const index: Record<string, { hash: string; translatedHash?: string; vector: string }> =
    source.entries;
  const vectors = new Map<string, number[]>();
  for (const expert of candidates) {
    const row = index[expert.slug];
    if (!row || hashText(matchText(expert)) !== row.hash) return null;
    if (
      language === "en" &&
      hashText(matchText(localizedProfile(expert, language))) !== row.translatedHash
    )
      return null;
    const key = `${language}:${expert.slug}`;
    const cached = decoded.get(key);
    if (cached) {
      vectors.set(expert.slug, cached);
      continue;
    }
    const bytes = Buffer.from(row.vector, "base64");
    if (bytes.length !== 384 * 4) return null;
    const vector = Array.from({ length: 384 }, (_, index) => bytes.readFloatLE(index * 4));
    if (!validVector(vector)) return null;
    decoded.set(key, vector);
    vectors.set(expert.slug, vector);
  }
  return vectors;
}

export async function hostedSimilarities(query: string, vectors: Map<string, number[]>) {
  if (busy || Date.now() < retryAfter) return null;
  busy = true;
  const cold = !engine;
  const started = performance.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const work = (async () => {
    engine ??= loadNativeEmbedder();
    try {
      const embed = await engine;
      const ready = performance.now();
      const vector = await embed(query, "query");
      return {
        scores: new Map([...vectors].map(([slug, other]) => [slug, cosineDot(vector, other)])),
        cold,
        loadMs: ready - started,
        inferMs: performance.now() - ready,
      };
    } catch {
      engine = undefined;
      retryAfter = Date.now() + 30_000;
      return null;
    } finally {
      busy = false;
    }
  })();
  try {
    return await Promise.race([
      work,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), 6000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

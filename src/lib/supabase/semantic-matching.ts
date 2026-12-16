import "server-only";
import { createHash } from "node:crypto";
import { matchText } from "@/lib/matching";
import { modelVersion, validVector } from "@/lib/matching-model";
import { publicClient, type CatalogExpert } from "./catalog";
import { supabaseConfig } from "./config";

export async function localSimilarities(query: string, candidates: CatalogExpert[]) {
  const port = Number(process.env.EXPERTHUB_MATCHING_PORT);
  if (
    !Number.isInteger(port) ||
    port < 1024 ||
    port > 65535 ||
    candidates.length < 1 ||
    candidates.length > 200
  )
    return null;
  const config = supabaseConfig();
  if (!config || !["127.0.0.1", "localhost", "[::1]"].includes(new URL(config.url).hostname))
    return null;
  const client = publicClient();
  if (!client) return null;
  const ids = candidates.flatMap(({ id }) => (id ? [id] : []));
  if (ids.length !== candidates.length) return null;
  const deadline = AbortSignal.timeout(1500);
  try {
    const response = await fetch(`http://127.0.0.1:${port}/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
      signal: deadline,
      cache: "no-store",
    });
    if (!response.ok) return null;
    const { model, vector } = await response.json();
    if (model !== modelVersion || !validVector(vector)) return null;
    const { data, error } = await client
      .rpc("score_expert_embeddings", {
        p_query: JSON.stringify(vector),
        p_model: modelVersion,
        p_experts: ids,
      })
      .abortSignal(deadline);
    if (error || data.length !== candidates.length) return null;
    const scored = new Map(data.map((row) => [row.expert_id, row]));
    const similarities = new Map<string, number>();
    for (const expert of candidates) {
      const row = scored.get(expert.id ?? "");
      const hash = createHash("sha256").update(matchText(expert)).digest("hex");
      if (!row || row.content_hash !== hash || !Number.isFinite(row.similarity)) return null;
      similarities.set(expert.slug, row.similarity);
    }
    return similarities;
  } catch {
    return null;
  }
}

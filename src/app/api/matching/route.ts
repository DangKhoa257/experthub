import { createHash, randomBytes } from "node:crypto";
import { eligibleMatches, scoreLocalizedMatches } from "@/lib/matching";
import { getLanguage } from "@/lib/i18n";
import { rankHosted } from "@/lib/hosted-ranking";
import { hostedSimilarities, hostedVectors } from "@/lib/hosted-embedding";
import { matchingInput } from "@/lib/matching-request";
import { matchingRateLimit } from "@/lib/matching-rate";
import { hostedMatchingEnabled, matchingCatalog } from "@/lib/supabase/matching-catalog";

export const runtime = "nodejs";
export const maxDuration = 10;
const headers = {
  "Cache-Control": "private, no-store",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const salt = randomBytes(16);
const perIp = matchingRateLimit(12);
const perInstance = matchingRateLimit(30);
const timing = (name: string, value: number) => `${name};dur=${value.toFixed(1)}`;
const reply = (status: number) => Response.json({ source: "keyword" }, { status, headers });

async function boundedJson(request: Request) {
  if (!request.body || !request.headers.get("content-type")?.startsWith("application/json"))
    return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let json = "";
  let bytes = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 2048) {
        await reader.cancel();
        return null;
      }
      json += decoder.decode(value, { stream: true });
    }
    const input: unknown = JSON.parse(json + decoder.decode());
    return input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (!hostedMatchingEnabled()) return reply(503);
  if (request.headers.get("sec-fetch-site") === "cross-site") return reply(403);
  const address = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "shared";
  const key = createHash("sha256").update(salt).update(address.slice(0, 128)).digest("hex");
  if (!perIp(key) || !perInstance("instance")) return reply(429);
  const body = await boundedJson(request);
  if (!body) return reply(400);
  const { query, filters, days } = matchingInput(body);
  const language = getLanguage(typeof body.language === "string" ? body.language : null);
  if (!/[\p{L}\p{N}]/u.test(query)) return reply(400);

  const start = performance.now();
  try {
    const { experts, open, preview } = await matchingCatalog(days, filters.category);
    const catalogMs = performance.now() - start;
    const eligible = eligibleMatches(
      experts,
      filters,
      new Map([...open].map(([key, times]) => [key, new Set(times.keys())])),
      language,
    );
    if (!eligible.length)
      return Response.json({ source: "empty", preview, cards: [] }, { headers });
    const vectors = hostedVectors(eligible, language);
    if (!vectors) return reply(503);
    const semantic = await hostedSimilarities(query, vectors);
    if (!semantic) return reply(503);
    const matches = rankHosted(scoreLocalizedMatches(query, eligible, language), semantic.scores);
    const cards = matches.map(({ expert, tags }) => ({
      expert,
      tags,
      times: Object.fromEntries(open.get(expert.id ?? expert.slug) ?? []),
    }));
    return Response.json(
      { source: "semantic", preview, cards },
      {
        headers: {
          ...headers,
          "Server-Timing": [
            timing(semantic.cold ? "model_cold" : "model_warm", semantic.loadMs),
            timing("catalog", catalogMs),
            timing("inference", semantic.inferMs),
            timing("matching", performance.now() - start),
          ].join(", "),
        },
      },
    );
  } catch {
    return reply(503);
  }
}

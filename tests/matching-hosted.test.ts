import { expect, it } from "vitest";
import { acceptsMatchingRequest, matchingInput } from "../src/lib/matching-request";
import { matchingRateLimit } from "../src/lib/matching-rate";
import { rankHosted } from "../src/lib/hosted-ranking";
import { scoreMatches } from "../src/lib/matching";
import { experts } from "../src/lib/experts";

it("accepts JSON with parameters and checks the declared byte budget before reading", () => {
  const headers = new Headers({ "content-type": "Application/JSON; charset=utf-8" });
  expect(acceptsMatchingRequest(headers)).toBe(true);
  headers.set("content-length", "2048");
  expect(acceptsMatchingRequest(headers)).toBe(true);
  headers.set("content-length", "2049");
  expect(acceptsMatchingRequest(headers)).toBe(false);
  headers.delete("content-length");
  headers.set("content-type", "application/json-seq");
  expect(acceptsMatchingRequest(headers)).toBe(false);
});

it("normalizes Vietnamese text and bounds matching fields", () => {
  expect(
    matchingInput({ q: "  Tôi cần SQL  ", duration: "30", availability: "7", maxPrice: "450000" }),
  ).toMatchObject({ query: "Tôi cần SQL", days: 7, filters: { duration: 30, maxPrice: 450000 } });
  expect(matchingInput({ q: "x".repeat(301), category: "invalid" })).toMatchObject({
    query: "",
    tooLong: true,
    filters: { category: undefined },
  });
});

it("bounds per-key requests and refreshes the window", () => {
  const rate = matchingRateLimit(2, 2);
  expect(rate("a", 0)).toBe(true);
  expect(rate("a", 15)).toBe(true);
  expect(rate("a", 30)).toBe(false);
  expect(rate("b", 40)).toBe(true);
  expect(rate("c", 50)).toBe(false);
  expect(rate("c", 60000)).toBe(true);
});

it("rejects low semantic evidence even when a skill matches and caps results", () => {
  const scored = scoreMatches(
    "Python",
    experts.map((expert) => ({ ...expert, services: [] })),
  );
  const noEvidence = new Map(scored.map(({ expert }) => [expert.slug, 0.5]));
  expect(rankHosted(scored, noEvidence)).toEqual([]);
  const highEvidence = new Map(scored.map(({ expert }) => [expert.slug, 0.94]));
  expect(rankHosted(scored, highEvidence)).toHaveLength(5);
});

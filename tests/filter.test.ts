import { describe, expect, it } from "vitest";
import { filterExperts } from "../src/lib/filter";

describe("catalog filters", () => {
  it("finds Vietnamese terms without diacritics", () => {
    expect(filterExperts({ query: "thuong hieu" }).map((item) => item.slug)).toContain("thanh-vy");
  });
  it("combines category and price constraints", () => {
    expect(
      filterExperts({ category: "data-ai", maxPrice: 400000 }).map((item) => item.slug),
    ).toEqual(["bao-ngoc"]);
  });
  it("sorts prices in stable order", () => {
    const rows = filterExperts({ sort: "low" });
    expect(rows[0].price).toBe(300000);
    expect(rows.at(-1)?.price).toBe(650000);
  });
  it("returns an empty set for unmatched terms", () => {
    expect(filterExperts({ query: "không có kết quả xyz" })).toEqual([]);
  });
});

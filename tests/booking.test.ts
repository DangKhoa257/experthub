import { describe, expect, it } from "vitest";
import { appointment, safeCheckoutReturn, vietnamDay } from "../src/lib/booking";
import { filterCatalog } from "../src/lib/catalog-filters";
import type { CatalogExpert } from "../src/lib/supabase/catalog";
import { experts } from "../src/lib/experts";

describe("booking display and return paths", () => {
  it("groups display dates in Vietnam across the UTC day boundary", () => {
    expect(vietnamDay("2026-12-15T18:00:00Z")).toBe(vietnamDay("2026-12-16T01:00:00Z"));
    const label = appointment("2026-12-15T16:45:00Z", "2026-12-15T17:15:00Z");
    expect(label).toMatch(/23:45.*16.*00:15.*GMT\+7/);
  });

  it("only resumes a known booking route with valid identifiers", () => {
    const id = "09b1ec5e-3e22-4381-ba63-90c58968c9ba";
    const path = `/book/minh-anh/checkout?service=${id}&slot=${id}`;
    expect(safeCheckoutReturn(path)).toBe(path);
    expect(safeCheckoutReturn(`//example.test${path}`)).toBeNull();
    expect(safeCheckoutReturn("/account/admin")).toBeNull();
  });
});

it("requires price, duration and availability to match the same service", () => {
  const expert: CatalogExpert = {
    ...experts[0],
    id: "expert",
    services: [
      { id: "short", title: "Short", description: "", duration_minutes: 30, price_vnd: 400000 },
      { id: "long", title: "Long", description: "", duration_minutes: 60, price_vnd: 600000 },
    ],
  };
  const open = new Map([["expert", new Set([60])]]);
  expect(filterCatalog([expert], { maxPrice: 500000 }, open)).toEqual([]);
  expect(filterCatalog([expert], { duration: 30 }, open)).toEqual([]);
  expect(filterCatalog([expert], { skill: "Python", duration: 60 }, open)[0].price).toBe(600000);
});

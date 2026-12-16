import { describe, expect, it } from "vitest";
import fixture from "../fixtures/matching/v14-catalog.json";
import { localizedProfile } from "../src/lib/catalog-language";
import { getLanguage, localPath, translate } from "../src/lib/i18n";
import type { Expert } from "../src/lib/experts";
import { appointment } from "../src/lib/booking";
import { money } from "../src/lib/experts";

describe("localization", () => {
  it("keeps public Vietnamese URLs and retains search and fragments when switching", () => {
    expect(getLanguage("en")).toBe("en");
    expect(getLanguage("fr")).toBe("vi");
    expect(localPath("/", "en")).toBe("/en");
    expect(localPath("/en", "vi")).toBe("/");
    expect(localPath("/en/experts?q=SQL#filters", "vi")).toBe("/experts?q=SQL#filters");
    expect(localPath("/experts?q=SQL#filters", "en")).toBe("/en/experts?q=SQL#filters");
    expect(localPath("//www.example.test/", "en")).toBe("//www.example.test/");
  });

  it("translates all 72 published seed fixture biographies and preserves identity", () => {
    expect(fixture.experts).toHaveLength(72);
    for (const row of fixture.experts) {
      const profile = row as unknown as Expert;
      const localized = localizedProfile(profile, "en");
      expect(localized.name).toBe(profile.name);
      expect(localized.slug).toBe(profile.slug);
      expect(localized.bio).not.toBe(profile.bio);
      expect(localized.role).not.toBe(profile.role);
      expect(localizedProfile(profile, "vi")).toBe(profile);
    }
  });

  it("interpolates labels without translating personal content or changing amounts and timezone", () => {
    expect(translate("en", "Lưu {v1}", { v1: "Bảo Ngọc" })).toBe("Save Bảo Ngọc");
    expect(translate("en", "constructor")).toBe("constructor");
    expect(money(380000, "en")).toBe("₫380,000");
    expect(money(380000, "vi")).toBe("380.000đ");
    expect(appointment("2026-06-01T02:00:00Z", "2026-06-01T02:30:00Z", "en")).toContain(
      "Monday, 1 June 2026, 09:00–09:30 (GMT+7)",
    );
  });
});

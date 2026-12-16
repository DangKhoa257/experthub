import { categories } from "./experts.ts";

export const maxQueryLength = 300;

export function acceptsMatchingRequest(headers: Headers) {
  const mediaType = headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  return mediaType === "application/json" && Number(headers.get("content-length")) <= 2048;
}

export function matchingInput(value: Record<string, unknown>) {
  const text = typeof value.q === "string" ? value.q.trim().normalize("NFC") : "";
  const category = categories.find(({ slug }) => slug === value.category)?.slug;
  const duration = value.duration === "30" ? 30 : value.duration === "60" ? 60 : undefined;
  const number = typeof value.maxPrice === "string" ? Number(value.maxPrice) : NaN;
  const maxPrice = Number.isSafeInteger(number) && number > 0 ? number : undefined;
  const skill = typeof value.skill === "string" ? value.skill.trim().slice(0, 100) : undefined;
  return {
    query: text.length <= maxQueryLength ? text : "",
    tooLong: text.length > maxQueryLength,
    days: value.availability === "7" ? 7 : 30,
    filters: { category, duration, maxPrice, skill },
  };
}

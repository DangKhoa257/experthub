export const uuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export function checkoutPath(slug: string, service: string, slot: string) {
  return `/book/${slug}/checkout?${new URLSearchParams({ service, slot })}`;
}

export function safeCheckoutReturn(value: unknown) {
  if (typeof value !== "string" || value.length > 250) return null;
  const [path, search, extra] = value.split("?");
  const slug = /^\/book\/([a-z0-9]+(?:-[a-z0-9]+)*)\/checkout$/.exec(path)?.[1];
  if (!slug || !search || extra !== undefined) return null;
  const params = new URLSearchParams(search);
  const service = params.get("service");
  const slot = params.get("slot");
  return uuid(service) && uuid(slot) ? checkoutPath(slug, service, slot) : null;
}

const timeZone = "Asia/Ho_Chi_Minh";
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" });
const dayLabelOptions: Intl.DateTimeFormatOptions = {
  timeZone,
  weekday: "short",
  day: "numeric",
  month: "numeric",
};
const dayLabel = {
  vi: new Intl.DateTimeFormat("vi-VN", dayLabelOptions),
  en: new Intl.DateTimeFormat("en-GB", dayLabelOptions),
};
const time = new Intl.DateTimeFormat("vi-VN", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const date = {
  vi: new Intl.DateTimeFormat("vi-VN", { timeZone, dateStyle: "full" }),
  en: new Intl.DateTimeFormat("en-GB", { timeZone, dateStyle: "full" }),
};
export const vietnamDay = (iso: string) => dayKey.format(new Date(iso));
export const vietnamDayLabel = (iso: string, language: "vi" | "en" = "vi") =>
  dayLabel[language].format(new Date(iso));
export const vietnamTime = (iso: string) => time.format(new Date(iso));
export const vietnamDate = (iso: string, language: "vi" | "en" = "vi") =>
  date[language].format(new Date(iso));
export const appointment = (starts: string, ends: string, language: "vi" | "en" = "vi") =>
  `${vietnamDate(starts, language)}, ${vietnamTime(starts)}–${vietnamDay(starts) === vietnamDay(ends) ? "" : `${vietnamDate(ends, language)}, `}${vietnamTime(ends)} (GMT+7)`;
export const bookingStatus = {
  confirmed: "Đã xác nhận",
  completed: "Đã hoàn thành",
  cancelled: "Đã hủy",
} as const;

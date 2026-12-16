import type { Database, Tables } from "./supabase/database.types";

export type Message = Tables<"booking_messages">;
export type Thread = Omit<
  Database["public"]["Functions"]["engagement_inbox"]["Returns"][number],
  "preview"
> & {
  preview: string | null;
};
export type Notice = Pick<
  Tables<"engagement_notifications">,
  "id" | "booking_id" | "event_kind" | "created_at" | "read_at"
>;
export type EngagementFeed = { favorites: string[]; notices: Notice[]; unread: number };

export const noticeText: Record<string, string> = {
  booked: "Lịch tư vấn đã được đặt",
  cancelled: "Lịch tư vấn đã được hủy",
  completed: "Buổi tư vấn đã hoàn thành",
  reviewed: "Buổi tư vấn có đánh giá mới",
  message: "Bạn nhận được tin nhắn mới",
};

export function noticeHref(notice: Notice) {
  return notice.event_kind === "message"
    ? `/account/inbox/${notice.booking_id}`
    : `/bookings/${notice.booking_id}`;
}

export function engagementTime(value: string, language: "vi" | "en" = "vi") {
  return dateTime[language].format(new Date(value));
}

const dateTimeOptions: Intl.DateTimeFormatOptions = {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
};
const dateTime = {
  vi: new Intl.DateTimeFormat("vi-VN", dateTimeOptions),
  en: new Intl.DateTimeFormat("en-GB", dateTimeOptions),
};

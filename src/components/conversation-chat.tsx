"use client";
import { useI18n } from "@/components/locale";

import Link from "@/components/locale";
import { useEffect, useRef, useState } from "react";
import { messageHistory, readMessages, sendMessage } from "@/app/account/engagement/actions";
import { vietnamDay, vietnamDayLabel, vietnamTime } from "@/lib/booking";
import { engagementTime, type Message, type Thread } from "@/lib/engagement";
import { useEngagement } from "./engagement-context";

type OutboxItem = { id: string; body: string; error: string | null };
const connectionLabel = {
  live: "Đang trực tuyến",
  connecting: "Đang kết nối…",
  retrying: "Đang kết nối lại…",
  offline: "Mất kết nối mạng",
};

function mergeMessages(earlier: Message[], incoming: Message[]) {
  return Array.from(
    new Map([...earlier, ...incoming].map((item) => [item.id, item])).values(),
  ).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}

export function ConversationChat({
  thread,
  initial,
  actor,
}: {
  thread: Thread;
  initial: Message[];
  actor: string;
}) {
  const { language, t } = useI18n();
  const { connection, revision, refresh } = useEngagement();
  const booking = thread.booking_id;
  const [messages, setMessages] = useState(initial);
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  const [draft, setDraft] = useState("");
  const [more, setMore] = useState(initial.length === 30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const stickToEnd = useRef(true);
  const lastRead = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    void messageHistory(booking)
      .then((current) => {
        if (active) setMessages((previous) => mergeMessages(previous, current));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [booking, revision]);

  useEffect(() => {
    const pane = scroll.current;
    if (pane && stickToEnd.current) pane.scrollTop = pane.scrollHeight;
    if (document.hidden || !navigator.onLine) return;
    const lastUnread = messages.findLast((item) => item.sender_id !== actor && !item.read_at);
    if (!lastUnread || lastRead.current === lastUnread.id) return;
    lastRead.current = lastUnread.id;
    void readMessages(booking, lastUnread.id).catch(() => {
      lastRead.current = null;
    });
  }, [messages, outbox.length, actor, booking, revision]);

  async function older() {
    const first = messages[0];
    if (!first) return;
    setLoading(true);
    setError("");
    const pane = scroll.current;
    const priorHeight = pane?.scrollHeight ?? 0;
    stickToEnd.current = false;
    try {
      const earlier = await messageHistory(booking, first.created_at);
      setMore(earlier.length === 30);
      setMessages((current) => mergeMessages(earlier, current));
      requestAnimationFrame(() => {
        if (pane) pane.scrollTop += pane.scrollHeight - priorHeight;
      });
    } catch {
      setError(t("Chưa tải được tin nhắn cũ. Hãy thử lại."));
    } finally {
      setLoading(false);
    }
  }

  async function deliver(item: OutboxItem) {
    setOutbox((previous) => [
      ...previous.filter(({ id }) => id !== item.id),
      { ...item, error: null },
    ]);
    let failure = t("Chưa gửi được. Hãy thử lại khi có kết nối.");
    try {
      if (!navigator.onLine) throw new Error("Offline");
      const result = await sendMessage(booking, item.id, item.body);
      if (result.error) {
        failure = t(result.error);
        throw new Error("Send failed");
      }
      try {
        const latest = await messageHistory(booking);
        setMessages((previous) => mergeMessages(previous, latest));
      } catch {
        // Broadcast or the next reconnect will load the acknowledged message.
      }
      setOutbox((previous) => previous.filter(({ id }) => id !== item.id));
      refresh();
    } catch {
      setOutbox((previous) =>
        previous.map((pending) =>
          pending.id === item.id ? { ...pending, error: failure } : pending,
        ),
      );
    }
  }

  return (
    <section className="dashboard-panel conversation-chat" aria-labelledby="chat-heading">
      <header>
        <h2 id="chat-heading">{thread.title}</h2>
        <p>
          {t(thread.service_title)} · {engagementTime(thread.starts_at, language)}
        </p>
        <div className="chat-header-links">
          <span className="dashboard-badge" data-connection={connection}>
            {t(connectionLabel[connection])}
          </span>
          <Link href={`/bookings/${booking}`} className="textlink">
            {t("Chi tiết lịch hẹn")}
          </Link>
        </div>
      </header>
      <div
        className="chat-history"
        role="log"
        aria-label={t("Lịch sử tin nhắn")}
        tabIndex={0}
        ref={scroll}
        onScroll={({ currentTarget }) => {
          stickToEnd.current =
            currentTarget.scrollHeight - currentTarget.scrollTop - currentTarget.clientHeight < 64;
        }}
      >
        {more && (
          <button className="book" type="button" disabled={loading} onClick={() => void older()}>
            {loading ? t("Đang tải…") : t("Tải tin nhắn cũ")}
          </button>
        )}
        {error && <p role="alert">{error}</p>}
        {!messages.length && !outbox.length && (
          <p className="dashboard-empty">{t("Chưa có tin nhắn cho lịch hẹn này.")}</p>
        )}
        {messages.map((item, index) => {
          const mine = item.sender_id === actor;
          const newDay =
            index === 0 ||
            vietnamDay(item.created_at) !== vietnamDay(messages[index - 1].created_at);
          return (
            <div key={item.id}>
              {newDay && <p className="chat-day">{vietnamDayLabel(item.created_at, language)}</p>}
              <div className={`chat-message ${mine ? "chat-mine" : ""}`}>
                <p>
                  <span className="sr-only">{mine ? t("Bạn: ") : `${thread.title}: `}</span>
                  {item.body}
                </p>
                <small>
                  <time dateTime={item.created_at}>{vietnamTime(item.created_at)}</time>
                  {mine && (item.read_at ? t(" · Đã đọc") : t(" · Đã gửi"))}
                </small>
              </div>
            </div>
          );
        })}
        {outbox
          .filter(({ id }) => !messages.some((item) => item.id === id))
          .map((item) => (
            <div key={item.id} className="chat-message chat-mine">
              <p>{item.body}</p>
              <small>{item.error || t("Đang gửi…")}</small>
              {item.error && (
                <button type="button" className="book" onClick={() => void deliver(item)}>
                  {t("Gửi lại")}
                </button>
              )}
            </div>
          ))}
      </div>
      {thread.can_message ? (
        <form
          className="chat-compose"
          onSubmit={(event) => {
            event.preventDefault();
            if (!draft.trim() || outbox.some((item) => !item.error) || outbox.length >= 5) return;
            stickToEnd.current = true;
            void deliver({ id: crypto.randomUUID(), body: draft.trim(), error: null });
            setDraft("");
          }}
        >
          <label htmlFor="chat-draft" className="sr-only">
            {t("Nội dung tin nhắn")}
          </label>
          <textarea
            id="chat-draft"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("Nhập tin nhắn…")}
            maxLength={1000}
            rows={2}
            required
          />
          <button
            className="button"
            type="submit"
            disabled={!draft.trim() || outbox.some((item) => !item.error) || outbox.length >= 5}
          >
            {t("Gửi")}
          </button>
          <small>{t("Văn bản tối đa 1.000 ký tự. Không chia sẻ thông tin nhạy cảm.")}</small>
          {outbox.length >= 5 && (
            <small>{t("Hãy gửi lại các tin đang chờ trước khi soạn thêm.")}</small>
          )}
        </form>
      ) : (
        <p className="notice">{t("Lịch hẹn này chưa có chuyên gia có thể nhận tin nhắn.")}</p>
      )}
    </section>
  );
}

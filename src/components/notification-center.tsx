"use client";
import { useI18n } from "@/components/locale";

import Link from "@/components/locale";
import { useEffect, useState } from "react";
import { noticePage, readNotices } from "@/app/account/engagement/actions";
import { engagementTime, noticeHref, noticeText, type Notice } from "@/lib/engagement";
import { useEngagement } from "./engagement-context";
import { EngagementIcon } from "./engagement-icons";

function NoticeItem({
  notice,
  mark,
  pending,
}: {
  notice: Notice;
  mark: (id: string) => void;
  pending: boolean;
}) {
  const { language, t } = useI18n();
  return (
    <li className="engagement-notice">
      <div>
        <Link href={noticeHref(notice)} className="textlink">
          {t(noticeText[notice.event_kind] ?? "Cập nhật lịch hẹn")}
        </Link>
        <small>
          <time dateTime={notice.created_at}>{engagementTime(notice.created_at, language)}</time>
          {!notice.read_at && t(" · Chưa đọc")}
        </small>
      </div>
      {!notice.read_at && (
        <button className="book" type="button" disabled={pending} onClick={() => mark(notice.id)}>
          {t("Đã đọc")}
        </button>
      )}
    </li>
  );
}

export function Notifications({ initial }: { initial?: Notice[] }) {
  const { t } = useI18n();
  const { feed, revision, refresh } = useEngagement();
  const [rows, setRows] = useState(initial ?? []);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const full = initial !== undefined;
  const notices = full ? rows : (feed?.notices ?? []);

  useEffect(() => {
    if (!full) return;
    let active = true;
    void noticePage(page)
      .then((current) => {
        if (active) setRows(current);
      })
      .catch(() => {
        if (active) setError(t("Chưa tải được thông báo. Hãy thử lại."));
      });
    return () => {
      active = false;
    };
  }, [revision, full, page, t]);

  async function mark(id?: string) {
    setBusy(true);
    setError("");
    try {
      if (!(await readNotices(id))) throw new Error("Unable to mark notification.");
      if (full)
        setRows((existing) =>
          existing.map((row) =>
            !row.read_at && (!id || row.id === id)
              ? { ...row, read_at: new Date().toISOString() }
              : row,
          ),
        );
      refresh();
    } catch {
      setError(t("Chưa cập nhật được thông báo. Hãy thử lại."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {(feed?.unread ?? notices.filter((notice) => !notice.read_at).length) > 0 && (
        <button className="book" type="button" disabled={busy} onClick={() => void mark()}>
          {t("Đánh dấu tất cả đã đọc")}
        </button>
      )}
      {error && (
        <p className="notice" role="alert">
          {error}{" "}
          <button
            type="button"
            className="book"
            onClick={() => {
              setError("");
              refresh();
            }}
          >
            {t("Tải lại")}
          </button>
        </p>
      )}
      {notices.length ? (
        <ul className="booking-list">
          {notices.map((notice) => (
            <NoticeItem
              key={notice.id}
              notice={notice}
              pending={busy}
              mark={(id) => void mark(id)}
            />
          ))}
        </ul>
      ) : (
        <p className="dashboard-empty">
          {!full && !feed ? t("Đang tải thông báo…") : t("Bạn chưa có thông báo.")}
        </p>
      )}
      {full && (page > 0 || rows.length === 30) && (
        <nav className="dashboard-nav" aria-label={t("Trang thông báo")}>
          <button
            type="button"
            className="book"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            {t("Trang trước")}
          </button>
          <button
            type="button"
            className="book"
            disabled={rows.length < 30}
            onClick={() => setPage(page + 1)}
          >
            {t("Trang sau")}
          </button>
        </nav>
      )}
    </>
  );
}

export function NotificationBell() {
  const { t } = useI18n();
  const { feed } = useEngagement();
  const count = feed?.unread ?? 0;
  return (
    <details className="notification-bell">
      <summary
        className="engagement-icon"
        aria-label={t("Thông báo, {v1} chưa đọc", { v1: count })}
      >
        <EngagementIcon name="bell" />
        {count > 0 && (
          <span className="engagement-counter" aria-hidden="true">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </summary>
      <div
        className="notification-dropdown"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            const details = event.currentTarget.closest("details");
            if (details) details.open = false;
            details?.querySelector("summary")?.focus();
          }
        }}
      >
        <strong>{t("Thông báo")}</strong>
        <Notifications />
        <Link
          href="/account/notifications"
          className="textlink"
          onClick={(event) => {
            const details = event.currentTarget.closest("details");
            if (details) details.open = false;
          }}
        >
          {t("Xem tất cả thông báo")}
        </Link>
      </div>
    </details>
  );
}

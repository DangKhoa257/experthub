"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { inboxRows } from "@/app/account/engagement/actions";
import { engagementTime, type Thread } from "@/lib/engagement";
import { useEngagement } from "./engagement-context";

export function ConversationInbox({
  initial,
  query = "",
  selected,
}: {
  initial: Thread[];
  query?: string;
  selected?: string;
}) {
  const { revision, refresh, connection } = useEngagement();
  const [rows, setRows] = useState(initial);
  const [page, setPage] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    void inboxRows(query, page)
      .then((result) => {
        if (active) {
          setRows(result);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [page, query, revision]);

  return (
    <aside
      className="dashboard-panel conversation-sidebar"
      aria-label="Cuộc trò chuyện"
      data-inbox-connection={connection}
    >
      <form action="/account/inbox" className="conversation-search">
        <label htmlFor="inbox-search" className="sr-only">
          Tìm cuộc trò chuyện
        </label>
        <input
          id="inbox-search"
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Tìm theo tên hoặc dịch vụ"
          maxLength={100}
        />
        <button type="submit" className="book">
          Tìm
        </button>
      </form>
      {error && (
        <p role="alert">
          Chưa tải được hộp thư.{" "}
          <button type="button" className="book" onClick={refresh}>
            Thử lại
          </button>
        </p>
      )}
      {rows.length ? (
        <ul className="booking-list conversation-list">
          {rows.map((row) => (
            <li key={row.booking_id}>
              <Link
                href={`/account/inbox/${row.booking_id}`}
                aria-current={row.booking_id === selected ? "page" : undefined}
              >
                <strong>{row.title}</strong>
                <span>{row.service_title}</span>
                <span className="conversation-preview">{row.preview || "Chưa có tin nhắn"}</span>
                <small>
                  {engagementTime(row.last_at)}
                  {row.unread > 0 ? ` · ${row.unread} chưa đọc` : ""}
                </small>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="dashboard-empty">
          {query
            ? "Không tìm thấy cuộc trò chuyện phù hợp."
            : "Các cuộc trò chuyện sẽ xuất hiện khi bạn có lịch hẹn."}
        </p>
      )}
      {(page > 0 || rows.length === 30) && (
        <nav className="dashboard-nav" aria-label="Trang hộp thư">
          <button
            type="button"
            className="book"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Trang trước
          </button>
          <button
            type="button"
            className="book"
            disabled={rows.length < 30}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </button>
        </nav>
      )}
    </aside>
  );
}

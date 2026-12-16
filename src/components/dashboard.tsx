import Link from "next/link";
import type { ReactNode } from "react";
import { appointment, bookingStatus } from "@/lib/booking";
import { money } from "@/lib/experts";
import type { Booking } from "@/lib/supabase/bookings";

export function DashboardCounts({ entries }: { entries: [string, ReactNode][] }) {
  return (
    <dl className="dashboard-counts">
      {entries.map(([label, amount]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{amount}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DashboardSection({
  id,
  title,
  children,
  label,
}: {
  id: string;
  title: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <section
      className="dashboard-panel"
      id={id}
      aria-label={label}
      aria-labelledby={label ? undefined : `${id}-heading`}
    >
      <h2 id={`${id}-heading`}>{title}</h2>
      {children}
    </section>
  );
}

export function BookingGroups({
  rows,
  now,
  expert = false,
}: {
  rows: Booking[];
  now: number;
  expert?: boolean;
}) {
  const groups = [
    {
      id: "upcoming",
      title: "Sắp tới",
      rows: rows.filter((row) => row.status === "confirmed" && Date.parse(row.starts_at) > now),
    },
    {
      id: "pending",
      title: "Đang diễn ra hoặc chờ hoàn thành",
      rows: rows
        .filter((row) => row.status === "confirmed" && Date.parse(row.starts_at) <= now)
        .reverse(),
    },
    {
      id: "completed",
      title: "Đã hoàn thành",
      rows: rows.filter((row) => row.status === "completed").reverse(),
    },
    {
      id: "cancelled",
      title: "Đã hủy",
      rows: rows.filter((row) => row.status === "cancelled").reverse(),
    },
  ];
  return groups.map(({ id, title, rows }) => (
    <DashboardSection key={id} id={id} label={title} title={`${title} (${rows.length})`}>
      {rows.length ? (
        <ul className="dashboard-list">
          {rows.map((booking) => {
            const when = appointment(booking.starts_at, booking.ends_at);
            const label =
              !expert && booking.status === "completed" ? "Chi tiết và đánh giá" : "Xem chi tiết";
            return (
              <li className="dashboard-row" key={booking.id}>
                <div>
                  <strong>
                    {expert
                      ? booking.service_title
                      : `${booking.expert_name} · ${booking.service_title}`}
                  </strong>
                  <p>{when}</p>
                  <p>
                    <span className={`dashboard-badge ${booking.status}`}>
                      {bookingStatus[booking.status]}
                    </span>{" "}
                    · {money(booking.price_vnd)}
                  </p>
                </div>
                <Link
                  href={`/bookings/${booking.id}`}
                  className="book"
                  aria-label={`Xem lịch với ${booking.expert_name} lúc ${when}`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="dashboard-empty">Chưa có lịch hẹn ở mục này.</p>
      )}
    </DashboardSection>
  ));
}

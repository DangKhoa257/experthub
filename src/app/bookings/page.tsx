import Link from "next/link";
import { redirect } from "next/navigation";
import { appointment, bookingStatus } from "@/lib/booking";
import { requireAccount } from "@/lib/supabase/account";
import { loadBookings, type Booking } from "@/lib/supabase/bookings";
import { supabaseConfig } from "@/lib/supabase/config";

export default async function BookingDashboard() {
  if (!supabaseConfig()) redirect("/demo");
  const { client, role } = await requireAccount();
  const { rows: data, snapshotTime: now } = await loadBookings(client);
  const groups: { title: string; rows: Booking[] }[] = [
    {
      title: "Sắp tới",
      rows: data.filter((row) => row.status === "confirmed" && Date.parse(row.starts_at) > now),
    },
    {
      title: "Đang diễn ra hoặc chờ hoàn thành",
      rows: data
        .filter((row) => row.status === "confirmed" && Date.parse(row.starts_at) <= now)
        .reverse(),
    },
    { title: "Đã hoàn thành", rows: data.filter((row) => row.status === "completed").reverse() },
    { title: "Đã hủy", rows: data.filter((row) => row.status === "cancelled").reverse() },
  ];
  return (
    <main className="wrap section booking-page">
      <div className="eyebrow">Bản demo</div>
      <h1>{role === "expert" ? "Lịch được phân công" : "Lịch hẹn của tôi"}</h1>
      <p className="intro">Thời gian hiển thị theo giờ Việt Nam (GMT+7).</p>
      {!data.length && (
        <Link href="/experts" className="button">
          Khám phá chuyên gia
        </Link>
      )}
      {groups.map(({ title, rows }) => (
        <section className="detail-section" key={title} aria-label={title}>
          <h2>{title}</h2>
          {rows.length ? (
            <ul className="booking-list">
              {rows.map((booking) => (
                <li className="service-card" key={booking.id}>
                  <div>
                    <strong>
                      {booking.expert_name} · {booking.service_title}
                    </strong>
                    <p>{appointment(booking.starts_at, booking.ends_at)}</p>
                    <small>{bookingStatus[booking.status]}</small>
                  </div>
                  <Link
                    href={`/bookings/${booking.id}`}
                    className="book"
                    aria-label={`Xem lịch với ${booking.expert_name} lúc ${appointment(booking.starts_at, booking.ends_at)}`}
                  >
                    Xem chi tiết
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Chưa có lịch hẹn ở mục này.</p>
          )}
        </section>
      ))}
    </main>
  );
}

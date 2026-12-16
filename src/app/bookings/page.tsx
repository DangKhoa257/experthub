import Link from "next/link";
import { redirect } from "next/navigation";
import { BookingGroups, DashboardCounts } from "@/components/dashboard";
import { requireAccount } from "@/lib/supabase/account";
import { loadBookings } from "@/lib/supabase/bookings";
import { supabaseConfig } from "@/lib/supabase/config";

export default async function BookingDashboard() {
  if (!supabaseConfig()) redirect("/demo");
  const { client, role } = await requireAccount();
  const { rows, snapshotTime } = await loadBookings(client);
  return (
    <main className="wrap section dashboard booking-page">
      <div className="dashboard-head">
        <div className="eyebrow">Tài khoản · Bản demo</div>
        <h1>{role === "expert" ? "Lịch hẹn của tài khoản" : "Lịch hẹn của tôi"}</h1>
        <p>
          Giờ Việt Nam (GMT+7). Mở chi tiết để hủy lịch trước giờ bắt đầu hoặc đánh giá lịch đã hoàn
          thành.
        </p>
        <nav className="dashboard-nav" aria-label="Các mục lịch hẹn">
          <Link href={role === "expert" ? "/account/expert" : "/account"}>
            ← Về bảng điều khiển
          </Link>
          <a href="#upcoming">Sắp tới</a>
          <a href="#pending">Chờ hoàn thành</a>
          <a href="#completed">Hoàn thành</a>
          <a href="#cancelled">Đã hủy</a>
        </nav>
        {!rows.length && role === "customer" && (
          <Link href="/experts" className="button">
            Khám phá chuyên gia
          </Link>
        )}
      </div>
      <DashboardCounts
        entries={[
          [
            "Lịch sắp tới",
            rows.filter(
              (row) => row.status === "confirmed" && Date.parse(row.starts_at) > snapshotTime,
            ).length,
          ],
          ["Đã hoàn thành", rows.filter((row) => row.status === "completed").length],
          ["Đã hủy", rows.filter((row) => row.status === "cancelled").length],
        ]}
      />
      <BookingGroups rows={rows} now={snapshotTime} />
    </main>
  );
}

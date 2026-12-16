import { localRedirect } from "@/lib/i18n-server";
import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { BookingGroups, DashboardCounts } from "@/components/dashboard";
import { requireAccount } from "@/lib/supabase/account";
import { loadBookings } from "@/lib/supabase/bookings";
import { supabaseConfig } from "@/lib/supabase/config";

export default async function BookingDashboard() {
  const redirect: (path: string) => never = await localRedirect();
  const { t } = await getI18n();
  if (!supabaseConfig()) redirect("/demo");
  const { client, role } = await requireAccount();
  const { rows, snapshotTime } = await loadBookings(client);
  return (
    <main className="wrap section dashboard booking-page">
      <div className="dashboard-head">
        <div className="eyebrow">{t("Tài khoản · Bản demo")}</div>
        <h1>{role === "expert" ? t("Lịch hẹn của tài khoản") : t("Lịch hẹn của tôi")}</h1>
        <p>
          {t(
            "Giờ Việt Nam (GMT+7). Mở chi tiết để hủy lịch trước giờ bắt đầu hoặc đánh giá lịch đã hoàn thành.",
          )}
        </p>
        <nav className="dashboard-nav" aria-label={t("Các mục lịch hẹn")}>
          <Link href={role === "expert" ? "/account/expert" : "/account"}>
            {t("← Về bảng điều khiển")}
          </Link>
          <a href="#upcoming">{t("Sắp tới")}</a>
          <a href="#pending">{t("Chờ hoàn thành")}</a>
          <a href="#completed">{t("Hoàn thành")}</a>
          <a href="#cancelled">{t("Đã hủy")}</a>
        </nav>
        {!rows.length && role === "customer" && (
          <Link href="/experts" className="button">
            {t("Khám phá chuyên gia")}
          </Link>
        )}
      </div>
      <DashboardCounts
        entries={[
          [
            t("Lịch sắp tới"),
            rows.filter(
              (row) => row.status === "confirmed" && Date.parse(row.starts_at) > snapshotTime,
            ).length,
          ],
          [t("Đã hoàn thành"), rows.filter((row) => row.status === "completed").length],
          [t("Đã hủy"), rows.filter((row) => row.status === "cancelled").length],
        ]}
      />
      <BookingGroups rows={rows} now={snapshotTime} />
    </main>
  );
}

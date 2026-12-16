import { localRedirect } from "@/lib/i18n-server";
import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { notFound } from "next/navigation";
import { appointment, bookingStatus, uuid } from "@/lib/booking";
import { money } from "@/lib/experts";
import { requireAccount } from "@/lib/supabase/account";
import { bookingColumns } from "@/lib/supabase/bookings";
import { supabaseConfig } from "@/lib/supabase/config";
import { DashboardSubmit } from "@/components/dashboard-submit";
import { cancel, complete, review } from "../actions";

const notices = {
  reserved: "Đã đặt lịch demo thành công.",
  cancelled: "Đã hủy lịch và hoàn tiền mô phỏng.",
  completed: "Đã đánh dấu lịch hẹn hoàn thành.",
  reviewed: "Đã gửi đánh giá demo.",
  invalid: "Chọn điểm từ 1 đến 5 và viết tối đa 500 ký tự.",
  failed: "Không thực hiện được yêu cầu. Hãy kiểm tra trạng thái lịch hẹn.",
} as const;

export default async function Receipt({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const redirect: (path: string) => never = await localRedirect();
  const { language, t } = await getI18n();
  if (!supabaseConfig()) redirect("/demo");
  const { id } = await params;
  if (!uuid(id)) notFound();
  const { client, role } = await requireAccount();
  const { data: booking, error } = await client
    .from("bookings")
    .select(bookingColumns)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Unable to load booking.");
  if (!booking) notFound();
  const { data: actions, error: actionsError } = await client.rpc("booking_actions", {
    p_booking: id,
  });
  if (actionsError) throw new Error("Unable to load booking actions.");
  const { status } = await searchParams;
  const noticeMatches =
    status === "invalid" ||
    status === "failed" ||
    (status === "reserved" && booking.status === "confirmed") ||
    (status === "cancelled" && booking.status === "cancelled") ||
    (status === "completed" && booking.status === "completed") ||
    (status === "reviewed" && actions?.includes("reviewed"));
  const notice = noticeMatches ? notices[status] : null;
  return (
    <main className="wrap section account-page">
      <section className="account-panel booking-receipt">
        <Link
          href={role === "expert" ? "/account/expert#appointments" : "/bookings"}
          className="textlink"
        >
          {role === "expert" ? t("← Lịch được phân công") : t("← Lịch hẹn của tôi")}
        </Link>
        <h1>{t("Biên nhận đặt lịch demo")}</h1>
        {notice && (
          <p role="status" className="notice">
            {t(notice)}
          </p>
        )}
        <dl className="booking-summary">
          <div>
            <dt>{t("Mã lịch")}</dt>
            <dd>{booking.id}</dd>
          </div>
          <div>
            <dt>{t("Chuyên gia")}</dt>
            <dd>{booking.expert_name}</dd>
          </div>
          <div>
            <dt>{t("Dịch vụ")}</dt>
            <dd>{t(booking.service_title)}</dd>
          </div>
          <div>
            <dt>{t("Thời gian")}</dt>
            <dd>{appointment(booking.starts_at, booking.ends_at, language)}</dd>
          </div>
          <div>
            <dt>{t("Trạng thái")}</dt>
            <dd>
              <span className={`dashboard-badge ${booking.status}`}>
                {t(bookingStatus[booking.status])}
              </span>
            </dd>
          </div>
          <div>
            <dt>{t("Tổng mô phỏng")}</dt>
            <dd>{money(booking.price_vnd, language)}</dd>
          </div>
          <div>
            <dt>{t("Thanh toán")}</dt>
            <dd>
              {booking.payment_status === "simulated_refunded"
                ? t("Hoàn tiền mô phỏng")
                : t("Đã thanh toán mô phỏng")}
            </dd>
          </div>
        </dl>
        {actions?.includes("cancel") && (
          <details className="management-item">
            <summary>{t("Hủy lịch hẹn")}</summary>
            <p>{t("Khung giờ sẽ được mở lại và khoản thanh toán mô phỏng sẽ được hoàn.")}</p>
            <form action={cancel.bind(null, id)}>
              <DashboardSubmit className="button outline" pendingText={t("Đang hủy…")}>
                {t("Hủy lịch demo")}
              </DashboardSubmit>
            </form>
          </details>
        )}
        {actions?.includes("complete") && (
          <form action={complete.bind(null, id)}>
            <DashboardSubmit pendingText={t("Đang cập nhật…")}>
              {t("Đánh dấu hoàn thành")}
            </DashboardSubmit>
          </form>
        )}
        {actions?.includes("reviewed") && <p>{t("Bạn đã đánh giá buổi tư vấn này.")}</p>}
        {actions?.includes("review") && (
          <form className="account-form" action={review.bind(null, id)}>
            <h2>{t("Đánh giá buổi tư vấn")}</h2>
            <p>{t("Điểm đánh giá là bắt buộc. Bạn có thể gửi kèm một nhận xét công khai.")}</p>
            <label>
              {t("Điểm đánh giá")}
              <select name="rating" required defaultValue="">
                <option value="" disabled>
                  {t("Chọn điểm")}
                </option>
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value}/5
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Nhận xét công khai")}
              <textarea
                name="body"
                maxLength={500}
                rows={4}
                placeholder={t("Chia sẻ trải nghiệm demo, tránh thông tin cá nhân.")}
              />
            </label>
            <DashboardSubmit pendingText={t("Đang gửi…")}>{t("Gửi đánh giá")}</DashboardSubmit>
          </form>
        )}
        <div className="account-links">
          <Link href={`/account/inbox/${booking.id}`}>{t("Tin nhắn lịch hẹn")}</Link>
          <Link href={`/experts/${booking.expert_slug}`}>{t("Xem hồ sơ chuyên gia")}</Link>
          {booking.status === "cancelled" && (
            <Link href={`/book/${booking.expert_slug}?service=${booking.service_id}`}>
              {t("Đặt lịch mới")}
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}

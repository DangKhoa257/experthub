import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { notFound } from "next/navigation";
import { checkoutPath, vietnamDay, vietnamDayLabel, vietnamTime } from "@/lib/booking";
import { money } from "@/lib/experts";
import { loadAvailability, loadExpert } from "@/lib/supabase/catalog";
import { BookingProgress } from "@/components/booking-progress";

export default async function Calendar({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; day?: string; status?: string }>;
}) {
  const { language, t } = await getI18n();
  const { slug } = await params;
  const query = await searchParams;
  const expert = await loadExpert(slug);
  if (!expert?.id) notFound();
  const service = expert.services.find((item) => item.id === query.service);
  const slots = service
    ? (await loadAvailability(expert.id)).filter(
        (slot) => slot.duration_minutes === service.duration_minutes,
      )
    : [];
  const days = Map.groupBy(slots, (slot) => vietnamDay(slot.starts_at));
  const activeDay = query.day && days.has(query.day) ? query.day : days.keys().next().value;
  const daySlots = activeDay ? (days.get(activeDay) ?? []) : [];

  return (
    <main className="wrap section booking-page">
      <Link href={`/experts/${slug}`} className="textlink">
        {t("← Hồ sơ") + " "}
        {expert.name}
      </Link>
      <div className="eyebrow">{t("Đặt lịch mô phỏng")}</div>
      <h1>{t("Chọn lịch tư vấn")}</h1>
      <p className="intro">{t("Lịch trong 30 ngày tới theo giờ Việt Nam (GMT+7).")}</p>
      <BookingProgress current={service ? 1 : 0} />
      {query.status && (
        <p className="notice" role="status">
          {query.status === "overlap"
            ? t("Lịch này trùng với một lịch hẹn của bạn.")
            : query.status === "limit"
              ? t(
                  "Bạn đã đạt giới hạn đặt lịch demo: tối đa 3 lịch đang hoạt động và 12 lượt đặt trong 24 giờ. Bạn có thể quản lý lịch hiện có trong Lịch hẹn của tôi.",
                )
              : t("Chưa đặt được lịch. Hãy chọn lại dịch vụ hoặc khung giờ.")}
        </p>
      )}
      {!service ? (
        <section className="booking-card">
          <h2>{t("Chọn dịch vụ")}</h2>
          {expert.services.length ? (
            <ul className="booking-list">
              {expert.services.map((item) => (
                <li className="service-card" key={item.id}>
                  <div>
                    <h3>{t(item.title)}</h3>
                    <p>{t(item.description)}</p>
                    <p>
                      {item.duration_minutes}
                      {" " + t("phút ·") + " "}
                      {money(item.price_vnd, language)}
                    </p>
                    <Link className="book" href={`/book/${slug}?service=${item.id}`}>
                      {t("Chọn dịch vụ") + " "}
                      <span className="sr-only">{t(item.title)}</span>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("Chuyên gia này chưa mở dịch vụ đặt lịch.")}</p>
          )}
        </section>
      ) : (
        <div className="detail-layout">
          <section className="booking-card">
            <h2>{t("Ngày và giờ")}</h2>
            <nav className="calendar-days" aria-label={t("Ngày còn lịch")}>
              {Array.from(days, ([day, entries]) => (
                <Link
                  key={day}
                  className="book"
                  aria-current={day === activeDay ? "date" : undefined}
                  href={`/book/${slug}?${new URLSearchParams({ service: service.id, day })}`}
                >
                  {vietnamDayLabel(entries[0].starts_at, language)}
                </Link>
              ))}
            </nav>
            {daySlots.length ? (
              <ul className="calendar-slots" aria-label={t("Khung giờ còn trống")}>
                {daySlots.map((slot) => (
                  <li key={slot.id}>
                    <Link className="book" href={checkoutPath(slug, service.id, slot.id)}>
                      {vietnamTime(slot.starts_at)}–{vietnamTime(slot.ends_at)}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                {t("Chưa có khung giờ cho dịch vụ này. Hãy thử dịch vụ khác hoặc quay lại sau.")}
              </p>
            )}
          </section>
          <aside className="booking-preview">
            <h2>{t("Dịch vụ")}</h2>
            <strong>{t(service.title)}</strong>
            <p>{t(service.description)}</p>
            <p>
              {service.duration_minutes}
              {" " + t("phút ·") + " "}
              {money(service.price_vnd, language)}
            </p>
            <Link className="book" href={`/book/${slug}`}>
              {t("Đổi dịch vụ")}
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}

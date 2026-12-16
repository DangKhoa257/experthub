import Link from "next/link";
import { notFound } from "next/navigation";
import { checkoutPath, vietnamDay, vietnamDayLabel, vietnamTime } from "@/lib/booking";
import { money } from "@/lib/experts";
import { loadAvailability, loadExpert } from "@/lib/supabase/catalog";

export default async function Calendar({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; day?: string; status?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const expert = await loadExpert(slug);
  if (!expert?.id) notFound();
  const service = expert.services.find((item) => item.id === query.service) ?? expert.services[0];
  const slots = (await loadAvailability(expert.id)).filter(
    (slot) => slot.duration_minutes === service.duration_minutes,
  );
  const days = Map.groupBy(slots, (slot) => vietnamDay(slot.starts_at));
  const activeDay = query.day && days.has(query.day) ? query.day : days.keys().next().value;
  const daySlots = activeDay ? (days.get(activeDay) ?? []) : [];

  return (
    <main className="wrap section booking-page">
      <Link href={`/experts/${slug}`} className="textlink">
        ← Hồ sơ {expert.name}
      </Link>
      <div className="eyebrow">Đặt lịch mô phỏng</div>
      <h1>Chọn lịch tư vấn</h1>
      <p className="intro">Lịch trong 30 ngày tới theo giờ Việt Nam (GMT+7).</p>
      {query.status && (
        <p className="notice" role="status">
          {query.status === "overlap"
            ? "Lịch này trùng với một lịch hẹn của bạn."
            : query.status === "limit"
              ? "Bạn đã đạt giới hạn đặt lịch demo: tối đa 3 lịch đang hoạt động và 12 lượt đặt trong 24 giờ. Bạn có thể quản lý lịch hiện có trong Lịch hẹn của tôi."
              : "Chưa đặt được lịch. Hãy chọn lại dịch vụ hoặc khung giờ."}
        </p>
      )}
      <div className="detail-layout">
        <section className="booking-card">
          <h2>Ngày và giờ</h2>
          <nav className="calendar-days" aria-label="Ngày còn lịch">
            {Array.from(days, ([day, entries]) => (
              <Link
                key={day}
                className="book"
                aria-current={day === activeDay ? "date" : undefined}
                href={`/book/${slug}?${new URLSearchParams({ service: service.id, day })}`}
              >
                {vietnamDayLabel(entries[0].starts_at)}
              </Link>
            ))}
          </nav>
          {daySlots.length ? (
            <ul className="calendar-slots" aria-label="Khung giờ còn trống">
              {daySlots.map((slot) => (
                <li key={slot.id}>
                  <Link className="book" href={checkoutPath(slug, service.id, slot.id)}>
                    {vietnamTime(slot.starts_at)}–{vietnamTime(slot.ends_at)}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Chưa có khung giờ cho dịch vụ này. Hãy thử dịch vụ khác hoặc quay lại sau.</p>
          )}
        </section>
        <aside className="booking-preview">
          <h2>Dịch vụ</h2>
          <nav className="calendar-services" aria-label="Chọn dịch vụ">
            {expert.services.map((item) => (
              <Link
                className="book"
                key={item.id}
                aria-current={item.id === service.id ? "true" : undefined}
                href={`/book/${slug}?service=${item.id}`}
              >
                {item.title} · {item.duration_minutes} phút · {money(item.price_vnd)}
              </Link>
            ))}
          </nav>
          <p>{service.description}</p>
        </aside>
      </div>
    </main>
  );
}

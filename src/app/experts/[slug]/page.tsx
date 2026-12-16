import { localizedProfile } from "@/lib/catalog-language";
import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { notFound } from "next/navigation";
import { categories, money } from "@/lib/experts";
import { ExpertPortrait } from "@/components/expert-portrait";
import { FavoriteButton } from "@/components/favorite-button";
import { vietnamDay, vietnamDayLabel } from "@/lib/booking";
import { loadAvailability, loadExpert, loadReviews } from "@/lib/supabase/catalog";
import { reviewerOnly } from "@/lib/supabase/config";
import { currentUser } from "@/lib/supabase/server";
export default async function ExpertDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { language, t } = await getI18n();
  const { slug } = await params;
  const profile = await loadExpert(slug);
  if (!profile) notFound();
  const expert = localizedProfile(profile, language);
  const category = categories.find((item) => item.slug === expert.category);
  const [slots, reviews] = await Promise.all([loadAvailability(expert.id), loadReviews(expert.id)]);
  const days = Map.groupBy(
    slots.filter((slot) =>
      expert.services.some((service) => service.duration_minutes === slot.duration_minutes),
    ),
    (slot) => vietnamDay(slot.starts_at),
  );
  return (
    <main className="wrap section detail">
      <Link href="/experts" className="textlink">
        {t("← Tất cả chuyên gia")}
      </Link>
      <div className="detail-layout">
        <div>
          <div className="detail-hero">
            <div className="detail-avatar">
              <ExpertPortrait expert={expert} />
            </div>
            <div>
              <div className="eyebrow">
                {t("HỒ SƠ HƯ CẤU ·") + " "}
                {t(category?.name ?? "")}
              </div>
              <div className="expert-title">
                <h1>{expert.name}</h1>
                {expert.id && <FavoriteButton id={expert.id} name={expert.name} />}
              </div>
              <p className="intro">{expert.role}</p>
            </div>
          </div>
          <section className="detail-section">
            <h2>{t("Về chuyên gia mẫu")}</h2>
            <p>{expert.bio}</p>
            {expert.experience !== undefined && (
              <p>
                <strong>{t("Kinh nghiệm minh họa")}</strong> · {expert.experience}
                {" " + t("năm")}
              </p>
            )}
            {expert.tags.length > 0 && (
              <>
                <h3>{t("Chuyên môn")}</h3>
                <ul className="tags booking-list">
                  {expert.tags.map((tag) => (
                    <li key={tag}>
                      <span>{tag}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p>
              {t(
                "Hồ sơ này được tạo cho bản demo sản phẩm, không đại diện cho một người tư vấn thực tế.",
              )}
            </p>
          </section>
          <section className="detail-section">
            <h2>{t("Dịch vụ minh họa")}</h2>
            <p>{t("Chọn chủ đề trao đổi phù hợp với mục tiêu của bạn.")}</p>
            {expert.services.map((service) => (
              <div className="service-card" key={service.id}>
                <div>
                  <h3>{t(service.title)}</h3>
                  <p>{t(service.description)}</p>
                  <small>
                    {service.duration_minutes}
                    {" " + t("phút")}
                  </small>
                  {expert.id && (
                    <Link className="textlink" href={`/book/${slug}?service=${service.id}`}>
                      {t("Xem lịch trống")}
                    </Link>
                  )}
                </div>
                <strong>{money(service.price_vnd, language)}</strong>
              </div>
            ))}
            {!expert.services.length && (
              <div className="service-card">
                <div>
                  <h3>{t("Trao đổi 1:1 theo mục tiêu của bạn")}</h3>
                  <p>{t("Phiên mẫu 45 phút để trao đổi câu hỏi, hướng đi và bước tiếp theo.")}</p>
                  <small>{t("45 phút · Chưa có lịch thực tế")}</small>
                </div>
                <strong>{money(expert.price, language)}</strong>
              </div>
            )}
          </section>
          {expert.id && (
            <section className="detail-section">
              <h2>{t("Lịch minh họa (GMT+7)")}</h2>
              {days.size ? (
                <>
                  <p>{t("Xem ngày còn lịch và chọn dịch vụ để xem giờ cụ thể.")}</p>
                  <ul className="calendar-days booking-list">
                    {Array.from(days, ([day, entries]) => (
                      <li key={day}>
                        <strong>{vietnamDayLabel(entries[0].starts_at, language)}</strong>
                        {expert.services
                          .filter((service) =>
                            entries.some(
                              (slot) => slot.duration_minutes === service.duration_minutes,
                            ),
                          )
                          .map((service) => (
                            <Link
                              key={service.id}
                              className="book"
                              href={`/book/${slug}?service=${service.id}&day=${day}`}
                            >
                              {t(service.title)}
                            </Link>
                          ))}
                      </li>
                    )).slice(0, 7)}
                  </ul>
                  {days.size > 7 && (
                    <Link className="textlink" href={`/book/${slug}`}>
                      {t("Xem thêm ngày")}
                    </Link>
                  )}
                </>
              ) : (
                <p>{t("Chưa có ngày còn lịch trong 30 ngày tới.")}</p>
              )}
            </section>
          )}
          {expert.id && (
            <section className="detail-section">
              <h2>{t("Đánh giá demo")}</h2>
              {reviews.length ? (
                <ul className="booking-list">
                  {reviews.map(({ id, rating, body }) => (
                    <li className="service-card" key={id}>
                      <div>
                        <strong>{rating}/5</strong>
                        {body && <p>{body}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{t("Chưa có đánh giá từ lịch hẹn đã hoàn thành.")}</p>
              )}
            </section>
          )}
        </div>
        <aside className="booking-preview">
          <div className="eyebrow">{t("BẢN XEM TRƯỚC")}</div>
          <h2>{t("Buổi tư vấn 1:1")}</h2>
          <p>
            {expert.services[0]?.duration_minutes ?? 45}
            {" " + t("phút cùng") + " "}
            {expert.name}
          </p>
          <strong>{money(expert.price, language)}</strong>
          <div className="notice">
            {t("Đặt lịch và thanh toán mô phỏng. Không có cuộc gọi hoặc khoản thu thực tế.")}
          </div>
          {days.size > 0 && (
            <Link href={`/book/${slug}`} className="button">
              {t("Chọn lịch tư vấn")}
            </Link>
          )}
          {!days.size || (reviewerOnly() && !(await currentUser())) ? (
            <div className="account-links">
              {!days.size && <p>{t("Hồ sơ này hiện chưa có khung giờ có thể đặt.")}</p>}
              <Link href="/demo" className="button outline">
                {t("Thử đặt lịch trong Demo Mode")}
              </Link>
            </div>
          ) : null}
        </aside>
      </div>
    </main>
  );
}

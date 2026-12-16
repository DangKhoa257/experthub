import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, money } from "@/lib/experts";
import { ExpertPortrait } from "@/components/expert-portrait";
import { FavoriteButton } from "@/components/favorite-button";
import { vietnamDay, vietnamDayLabel } from "@/lib/booking";
import { loadAvailability, loadExpert, loadReviews } from "@/lib/supabase/catalog";
import { reviewerOnly } from "@/lib/supabase/config";
import { currentUser } from "@/lib/supabase/server";
export default async function ExpertDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const expert = await loadExpert(slug);
  if (!expert) notFound();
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
        ← Tất cả chuyên gia
      </Link>
      <div className="detail-layout">
        <div>
          <div className="detail-hero">
            <div className="detail-avatar">
              <ExpertPortrait expert={expert} />
            </div>
            <div>
              <div className="eyebrow">HỒ SƠ HƯ CẤU · {category?.name}</div>
              <div className="expert-title">
                <h1>{expert.name}</h1>
                {expert.id && <FavoriteButton id={expert.id} name={expert.name} />}
              </div>
              <p className="intro">{expert.role}</p>
            </div>
          </div>
          <section className="detail-section">
            <h2>Về chuyên gia mẫu</h2>
            <p>{expert.bio}</p>
            {expert.experience !== undefined && (
              <p>
                <strong>Kinh nghiệm minh họa</strong> · {expert.experience} năm
              </p>
            )}
            {expert.tags.length > 0 && (
              <>
                <h3>Chuyên môn</h3>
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
              Hồ sơ này được tạo cho bản demo sản phẩm, không đại diện cho một người tư vấn thực tế.
            </p>
          </section>
          <section className="detail-section">
            <h2>Dịch vụ minh họa</h2>
            <p>Chọn chủ đề trao đổi phù hợp với mục tiêu của bạn.</p>
            {expert.services.map((service) => (
              <div className="service-card" key={service.id}>
                <div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <small>{service.duration_minutes} phút</small>
                  {expert.id && (
                    <Link className="textlink" href={`/book/${slug}?service=${service.id}`}>
                      Xem lịch trống
                    </Link>
                  )}
                </div>
                <strong>{money(service.price_vnd)}</strong>
              </div>
            ))}
            {!expert.services.length && (
              <div className="service-card">
                <div>
                  <h3>Trao đổi 1:1 theo mục tiêu của bạn</h3>
                  <p>Phiên mẫu 45 phút để trao đổi câu hỏi, hướng đi và bước tiếp theo.</p>
                  <small>45 phút · Chưa có lịch thực tế</small>
                </div>
                <strong>{money(expert.price)}</strong>
              </div>
            )}
          </section>
          {expert.id && (
            <section className="detail-section">
              <h2>Lịch minh họa (GMT+7)</h2>
              {days.size ? (
                <>
                  <p>Xem ngày còn lịch và chọn dịch vụ để xem giờ cụ thể.</p>
                  <ul className="calendar-days booking-list">
                    {Array.from(days, ([day, entries]) => (
                      <li key={day}>
                        <strong>{vietnamDayLabel(entries[0].starts_at)}</strong>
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
                              {service.title}
                            </Link>
                          ))}
                      </li>
                    )).slice(0, 7)}
                  </ul>
                  {days.size > 7 && (
                    <Link className="textlink" href={`/book/${slug}`}>
                      Xem thêm ngày
                    </Link>
                  )}
                </>
              ) : (
                <p>Chưa có ngày còn lịch trong 30 ngày tới.</p>
              )}
            </section>
          )}
          {expert.id && (
            <section className="detail-section">
              <h2>Đánh giá demo</h2>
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
                <p>Chưa có đánh giá từ lịch hẹn đã hoàn thành.</p>
              )}
            </section>
          )}
        </div>
        <aside className="booking-preview">
          <div className="eyebrow">BẢN XEM TRƯỚC</div>
          <h2>Buổi tư vấn 1:1</h2>
          <p>
            {expert.services[0]?.duration_minutes ?? 45} phút cùng {expert.name}
          </p>
          <strong>{money(expert.price)}</strong>
          <div className="notice">
            Đặt lịch và thanh toán mô phỏng. Không có cuộc gọi hoặc khoản thu thực tế.
          </div>
          {days.size > 0 && (
            <Link href={`/book/${slug}`} className="button">
              Chọn lịch tư vấn
            </Link>
          )}
          {!days.size || (reviewerOnly() && !(await currentUser())) ? (
            <div className="account-links">
              {!days.size && <p>Hồ sơ này hiện chưa có khung giờ có thể đặt.</p>}
              <Link href="/demo" className="button outline">
                Thử đặt lịch trong Demo Mode
              </Link>
            </div>
          ) : null}
        </aside>
      </div>
    </main>
  );
}

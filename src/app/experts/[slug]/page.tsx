import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, experts, money } from "@/lib/experts";
import { ExpertPortrait } from "@/components/expert-portrait";
import { appointment } from "@/lib/booking";
import { loadAvailability, loadCatalog, loadReviews } from "@/lib/supabase/catalog";
export function generateStaticParams() {
  return experts.map(({ slug }) => ({ slug }));
}
export default async function ExpertDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const expert = (await loadCatalog()).find((item) => item.slug === slug);
  if (!expert) notFound();
  const category = categories.find((item) => item.slug === expert.category);
  const [slots, reviews] = await Promise.all([loadAvailability(expert.id), loadReviews(expert.id)]);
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
              <h1>{expert.name}</h1>
              <p className="intro">{expert.role}</p>
              <div className="tags">
                {expert.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </div>
          </div>
          <section className="detail-section">
            <h2>Về chuyên gia mẫu</h2>
            <p>{expert.bio}</p>
            {expert.experience !== undefined && <p>{expert.experience} năm kinh nghiệm minh họa</p>}
            <p>
              Hồ sơ này được tạo cho bản demo sản phẩm, không đại diện cho một người tư vấn thực tế.
            </p>
          </section>
          <section className="detail-section">
            <h2>Dịch vụ minh họa</h2>
            {expert.services.map((service) => (
              <div className="service-card" key={service.id}>
                <div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <small>{service.duration_minutes} phút</small>
                  <Link className="textlink" href={`/book/${slug}?service=${service.id}`}>
                    Xem lịch trống
                  </Link>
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
            {!!slots.length && (
              <div className="detail-section">
                <h2>Lịch minh họa (GMT+7)</h2>
                <ul>
                  {slots.slice(0, 3).map((slot) => (
                    <li key={slot.id}>{appointment(slot.starts_at, slot.ends_at)}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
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
          {expert.id ? (
            <Link href={`/book/${slug}`} className="button">
              Chọn lịch tư vấn
            </Link>
          ) : (
            <p>Lịch hẹn cần kết nối cơ sở dữ liệu.</p>
          )}
        </aside>
      </div>
    </main>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, experts, money } from "@/lib/experts";
import { ExpertPortrait } from "@/components/expert-portrait";
import { loadAvailability, loadCatalog } from "@/lib/supabase/catalog";
export function generateStaticParams() {
  return experts.map(({ slug }) => ({ slug }));
}
export default async function ExpertDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const expert = (await loadCatalog()).find((item) => item.slug === slug);
  if (!expert) notFound();
  const category = categories.find((item) => item.slug === expert.category);
  const slots = await loadAvailability(expert.id);
  const slotDate = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  });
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
                  {slots.map((slot) => (
                    <li key={slot.id}>
                      {slotDate.formatRange(new Date(slot.starts_at), new Date(slot.ends_at))}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
        <aside className="booking-preview">
          <div className="eyebrow">BẢN XEM TRƯỚC</div>
          <h2>Buổi tư vấn 1:1</h2>
          <p>
            {expert.services[0]?.duration_minutes ?? 45} phút cùng {expert.name}
          </p>
          <strong>{money(expert.price)}</strong>
          <div className="notice">
            Đặt lịch và thanh toán chưa hoạt động. Không có cuộc gọi hoặc khoản thu thực tế.
          </div>
          <Link href="/experts" className="button outline">
            Khám phá thêm chuyên gia
          </Link>
        </aside>
      </div>
    </main>
  );
}

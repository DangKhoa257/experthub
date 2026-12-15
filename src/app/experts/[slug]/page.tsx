import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, experts, money } from "@/lib/experts";
export function generateStaticParams() {
  return experts.map(({ slug }) => ({ slug }));
}
export default async function ExpertDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const expert = experts.find((item) => item.slug === slug);
  if (!expert) notFound();
  const category = categories.find((item) => item.slug === expert.category);
  return (
    <main className="wrap section detail">
      <Link href="/experts" className="textlink">
        ← Tất cả chuyên gia
      </Link>
      <div className="detail-layout">
        <div>
          <div className="detail-hero">
            <div
              className="detail-avatar"
              style={{ backgroundColor: expert.color }}
              aria-hidden="true"
            >
              {expert.initials}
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
            <p>
              Hồ sơ này được tạo cho bản demo sản phẩm, không đại diện cho một người tư vấn thực tế.
            </p>
          </section>
          <section className="detail-section">
            <h2>Dịch vụ minh họa</h2>
            <div className="service-card">
              <div>
                <h3>Trao đổi 1:1 theo mục tiêu của bạn</h3>
                <p>Phiên mẫu 45 phút để trao đổi câu hỏi, hướng đi và bước tiếp theo.</p>
                <small>45 phút · Chưa có lịch thực tế</small>
              </div>
              <strong>{money(expert.price)}</strong>
            </div>
          </section>
        </div>
        <aside className="booking-preview">
          <div className="eyebrow">BẢN XEM TRƯỚC</div>
          <h2>Buổi tư vấn 1:1</h2>
          <p>45 phút cùng {expert.name}</p>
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

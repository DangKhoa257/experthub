import Link from "next/link";
import { money, type Expert } from "@/lib/experts";
export function ExpertCard({ expert }: { expert: Expert }) {
  return (
    <article className="expertcard">
      <div className="expertimg" style={{ backgroundColor: expert.color }}>
        <div className="portrait" aria-hidden="true">
          <span>{expert.initials}</span>
        </div>
        <span className="demo">HỒ SƠ DEMO</span>
      </div>
      <div className="expertbody">
        <h3>{expert.name}</h3>
        <p>{expert.role}</p>
        <div className="tags">
          {expert.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <div className="nextslot">Lịch hẹn chỉ là bản xem trước</div>
        <div className="cardfoot">
          <div>
            <strong>{money(expert.price)}</strong>
            <br />
            <small>/ 45 phút · giá minh họa</small>
          </div>
          <Link className="book" href={`/experts/${expert.slug}`}>
            Xem hồ sơ ↗
          </Link>
        </div>
      </div>
    </article>
  );
}

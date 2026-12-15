import Link from "next/link";
import { money } from "@/lib/experts";
import type { CatalogExpert } from "@/lib/supabase/catalog";
import { ExpertPortrait } from "./expert-portrait";
export function ExpertCard({
  expert,
  reason,
}: {
  expert: CatalogExpert;
  reason?: React.ReactNode;
}) {
  return (
    <article className="expertcard">
      <div className="expertimg">
        <ExpertPortrait expert={expert} />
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
        {reason ?? (
          <div className="nextslot">{expert.id ? "Lịch hẹn mô phỏng" : "Hồ sơ xem trước"}</div>
        )}
        <div className="cardfoot">
          <div>
            <strong>{money(expert.price)}</strong>
            <br />
            <small>/ {expert.services[0]?.duration_minutes ?? 45} phút · giá minh họa</small>
          </div>
          <Link className="book" href={`/experts/${expert.slug}`}>
            Xem hồ sơ ↗
          </Link>
        </div>
      </div>
    </article>
  );
}

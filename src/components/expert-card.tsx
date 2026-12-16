import { money } from "@/lib/experts";
import type { CatalogExpert } from "@/lib/supabase/catalog";
import { ExpertPortrait } from "./expert-portrait";
import { ProfileLink } from "./profile-link";
import { FavoriteButton } from "./favorite-button";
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
        {expert.id && <FavoriteButton id={expert.id} name={expert.name} />}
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
          <ProfileLink slug={expert.slug} />
        </div>
      </div>
    </article>
  );
}

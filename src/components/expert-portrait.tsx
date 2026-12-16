import type { Expert } from "@/lib/experts";
import { SiteIcon } from "./site-icon";

export function ExpertPortrait({ expert }: { expert: Expert }) {
  const variant = [...expert.slug].reduce((sum, character) => sum + character.charCodeAt(0), 0) % 3;
  return (
    <div
      className="portrait flagship-portrait"
      data-category={expert.category}
      data-variant={variant}
      aria-hidden="true"
    >
      <span className="portrait-initials">{expert.initials}</span>
      <span className="portrait-emblem">
        <SiteIcon name={expert.category} size={24} />
      </span>
    </div>
  );
}

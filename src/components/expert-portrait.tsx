import Image from "next/image";
import type { Expert } from "@/lib/experts";

const illustrated = new Set([
  "minh-anh",
  "gia-huy",
  "thanh-vy",
  "quang-nam",
  "ha-linh",
  "duc-phuc",
]);

export function ExpertPortrait({ expert }: { expert: Expert }) {
  return (
    <div className="portrait" style={{ backgroundColor: expert.color }} aria-hidden="true">
      {illustrated.has(expert.slug) ? (
        <Image
          src={`/portraits/${expert.slug}.svg`}
          alt=""
          fill
          sizes="(max-width: 720px) 100vw, 300px"
        />
      ) : (
        <span>{expert.initials}</span>
      )}
    </div>
  );
}

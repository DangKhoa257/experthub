"use client";

import Link, { useLinkStatus } from "next/link";
import { useState } from "react";

function ProfileLinkStatus() {
  const { pending } = useLinkStatus();
  return (
    <span aria-hidden="true" className="profile-link-pending" data-pending={pending || undefined}>
      {pending ? "…" : "↗"}
    </span>
  );
}

export function ProfileLink({ slug }: { slug: string }) {
  const [prefetch, setPrefetch] = useState<boolean | null>(null);
  return (
    <Link
      className="book profile-link"
      href={`/experts/${slug}`}
      prefetch={prefetch}
      onMouseEnter={() => setPrefetch(true)}
      onFocus={() => setPrefetch(true)}
    >
      Xem hồ sơ <ProfileLinkStatus />
    </Link>
  );
}

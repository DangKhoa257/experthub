"use client";
import { useI18n } from "@/components/locale";

import Link from "@/components/locale";
import { useLinkStatus } from "next/link";
import { useState } from "react";

function ProfileLinkStatus() {
  const { pending } = useLinkStatus();
  const { t } = useI18n();
  return (
    <>
      <span aria-hidden="true" className="profile-link-pending" data-pending={pending || undefined}>
        {pending ? "…" : "↗"}
      </span>
      <span className="sr-only" role="status">
        {pending ? t("Đang tải hồ sơ chuyên gia") : ""}
      </span>
    </>
  );
}

export function ProfileLink({ slug }: { slug: string }) {
  const { t } = useI18n();
  const [prefetch, setPrefetch] = useState<boolean | null>(null);
  return (
    <Link
      className="book profile-link"
      href={`/experts/${slug}`}
      prefetch={prefetch}
      onMouseEnter={() => setPrefetch(true)}
      onFocus={() => setPrefetch(true)}
    >
      {t("Xem hồ sơ") + " "}
      <ProfileLinkStatus />
    </Link>
  );
}

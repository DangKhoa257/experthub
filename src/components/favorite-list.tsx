"use client";
import { useI18n } from "@/components/locale";

import Link from "@/components/locale";
import type { ReactNode } from "react";
import { useEngagement } from "./engagement-context";

export function FavoriteList({ items }: { items: { id: string; card: ReactNode }[] }) {
  const { t } = useI18n();
  const { feed } = useEngagement();
  const visible = feed ? items.filter(({ id }) => feed.favorites.includes(id)) : items;
  return visible.length ? (
    <div className="expertgrid">
      {visible.map(({ id, card }) => (
        <div key={id}>{card}</div>
      ))}
    </div>
  ) : (
    <div className="dashboard-panel">
      <p>{t("Chưa có chuyên gia đã lưu để hiển thị.")}</p>
      <Link href="/experts" className="button">
        {t("Khám phá chuyên gia")}
      </Link>
    </div>
  );
}

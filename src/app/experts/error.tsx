"use client";
import { useI18n } from "@/components/locale";

export default function CatalogError({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  return (
    <main className="wrap section notice-page">
      <h1>{t("Chưa tải được dữ liệu chuyên gia")}</h1>
      <p className="intro">{t("Vui lòng thử lại sau ít phút.")}</p>
      <button className="button" type="button" onClick={reset}>
        {t("Thử lại")}
      </button>
    </main>
  );
}

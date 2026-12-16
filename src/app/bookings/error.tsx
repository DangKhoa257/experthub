"use client";
import { useI18n } from "@/components/locale";

import Link from "@/components/locale";

export default function BookingsError({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  return (
    <main className="wrap section dashboard">
      <section className="dashboard-panel">
        <h1>{t("Chưa tải được lịch hẹn")}</h1>
        <p role="alert">{t("Dữ liệu tạm thời không khả dụng.")}</p>
        <button className="button" onClick={reset}>
          {t("Thử lại")}
        </button>{" "}
        <Link href="/account" className="textlink">
          {t("Về tài khoản")}
        </Link>
      </section>
    </main>
  );
}

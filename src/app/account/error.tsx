"use client";
import { useI18n } from "@/components/locale";

import Link from "@/components/locale";

export default function AccountError({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  return (
    <main className="wrap section dashboard">
      <section className="dashboard-panel">
        <h1>{t("Chưa tải được tài khoản")}</h1>
        <p role="alert">{t("Dữ liệu tạm thời không khả dụng.")}</p>
        <button className="button" onClick={reset}>
          {t("Thử lại")}
        </button>{" "}
        <Link href="/" className="textlink">
          {t("Về trang chủ")}
        </Link>
      </section>
    </main>
  );
}

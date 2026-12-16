import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { currentUser } from "@/lib/supabase/server";
import { Brand } from "./brand";
import { NotificationBell } from "./notification-center";
import { EngagementIcon } from "./engagement-icons";
import { Suspense } from "react";
import { LanguageSwitch } from "./language-switch";

export async function SiteHeader() {
  const { t } = await getI18n();
  const user = await currentUser();
  const accountHref = user ? "/account" : "/auth/login";
  const accountLabel = user ? t("Tài khoản") : t("Đăng nhập");
  return (
    <header className="top">
      <div className="wrap nav">
        <Brand variant="mobile" />
        <nav className="navlinks" aria-label={t("Điều hướng chính")}>
          <Link href="/experts">{t("Khám phá")}</Link>
          <Link href="/#match">{t("Tìm chuyên gia")}</Link>
          <Link href="/#how">{t("Cách hoạt động")}</Link>
        </nav>
        <div className="navright">
          <Link href="/bookings">{t("Lịch hẹn")}</Link>
          <Link href={accountHref}>{accountLabel}</Link>
          <Link className="button small" href="/experts">
            {t("Bắt đầu ↗")}
          </Link>
        </div>
        <div className="desktop-language">
          <Suspense>
            <LanguageSwitch />
          </Suspense>
        </div>
        {user && (
          <div className="engagement-header">
            <Link href="/account/inbox" className="engagement-icon" aria-label={t("Hộp thư")}>
              <EngagementIcon name="chat" />
            </Link>
            <NotificationBell />
          </div>
        )}
        <details className="mobile-menu">
          <summary aria-label={t("Mở menu")}>☰</summary>
          <nav aria-label={t("Điều hướng di động")}>
            <Link href="/experts">{t("Khám phá")}</Link>
            <Link href="/#match">{t("Tìm chuyên gia")}</Link>
            <Link href="/#how">{t("Cách hoạt động")}</Link>
            <Link href="/bookings">{t("Lịch hẹn")}</Link>
            <Link href={accountHref}>{accountLabel}</Link>
            {user && <Link href="/account/favorites">{t("Chuyên gia đã lưu")}</Link>}
            <Suspense>
              <LanguageSwitch />
            </Suspense>
          </nav>
        </details>
      </div>
    </header>
  );
}

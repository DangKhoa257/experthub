import Link from "next/link";
import { currentUser } from "@/lib/supabase/server";
import { Brand } from "./brand";
import { NotificationBell } from "./notification-center";
import { EngagementIcon } from "./engagement-icons";

export async function SiteHeader() {
  const user = await currentUser();
  const accountHref = user ? "/account" : "/auth/login";
  const accountLabel = user ? "Tài khoản" : "Đăng nhập";
  return (
    <header className="top">
      <div className="wrap nav">
        <Brand variant="mobile" />
        <nav className="navlinks" aria-label="Điều hướng chính">
          <Link href="/experts">Khám phá</Link>
          <Link href="/#match">Tìm chuyên gia</Link>
          <Link href="/#how">Cách hoạt động</Link>
        </nav>
        <div className="navright">
          <Link href="/bookings">Lịch hẹn</Link>
          <Link href={accountHref}>{accountLabel}</Link>
          <Link className="button small" href="/experts">
            Bắt đầu ↗
          </Link>
        </div>
        {user && (
          <div className="engagement-header">
            <Link href="/account/inbox" className="engagement-icon" aria-label="Hộp thư">
              <EngagementIcon name="chat" />
            </Link>
            <NotificationBell />
          </div>
        )}
        <details className="mobile-menu">
          <summary aria-label="Mở menu">☰</summary>
          <nav aria-label="Điều hướng di động">
            <Link href="/experts">Khám phá</Link>
            <Link href="/#match">Tìm chuyên gia</Link>
            <Link href="/#how">Cách hoạt động</Link>
            <Link href="/bookings">Lịch hẹn</Link>
            <Link href={accountHref}>{accountLabel}</Link>
            {user && <Link href="/account/favorites">Chuyên gia đã lưu</Link>}
          </nav>
        </details>
      </div>
    </header>
  );
}

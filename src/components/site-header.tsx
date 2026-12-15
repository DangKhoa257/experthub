import Link from "next/link";
import { currentUser } from "@/lib/supabase/server";

export async function SiteHeader() {
  const user = await currentUser();
  const accountHref = user ? "/account" : "/auth/login";
  const accountLabel = user ? "Tài khoản" : "Đăng nhập";
  return (
    <header className="top">
      <div className="wrap nav">
        <Link href="/" className="logo" aria-label="ExpertHub trang chủ">
          <span className="mark" aria-hidden="true">
            ✳
          </span>
          ExpertHub<span className="logo-dot">.</span>
        </Link>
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
        <details className="mobile-menu">
          <summary aria-label="Mở menu">☰</summary>
          <nav aria-label="Điều hướng di động">
            <Link href="/experts">Khám phá</Link>
            <Link href="/#match">Tìm chuyên gia</Link>
            <Link href="/#how">Cách hoạt động</Link>
            <Link href="/bookings">Lịch hẹn</Link>
            <Link href={accountHref}>{accountLabel}</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}

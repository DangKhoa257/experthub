import Link from "next/link";

export function SiteHeader() {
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
          <Link href="/demo">Lịch hẹn</Link>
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
            <Link href="/demo">Lịch hẹn</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}

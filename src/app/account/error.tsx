"use client";

import Link from "next/link";

export default function AccountError({ reset }: { reset: () => void }) {
  return (
    <main className="wrap section dashboard">
      <section className="dashboard-panel">
        <h1>Chưa tải được tài khoản</h1>
        <p role="alert">Dữ liệu tạm thời không khả dụng.</p>
        <button className="button" onClick={reset}>
          Thử lại
        </button>{" "}
        <Link href="/" className="textlink">
          Về trang chủ
        </Link>
      </section>
    </main>
  );
}

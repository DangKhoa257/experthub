"use client";

import Link from "next/link";

export default function BookingsError({ reset }: { reset: () => void }) {
  return (
    <main className="wrap section dashboard">
      <section className="dashboard-panel">
        <h1>Chưa tải được lịch hẹn</h1>
        <p role="alert">Dữ liệu tạm thời không khả dụng.</p>
        <button className="button" onClick={reset}>
          Thử lại
        </button>{" "}
        <Link href="/account" className="textlink">
          Về tài khoản
        </Link>
      </section>
    </main>
  );
}

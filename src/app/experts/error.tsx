"use client";

export default function CatalogError({ reset }: { reset: () => void }) {
  return (
    <main className="wrap section notice-page">
      <h1>Chưa tải được dữ liệu chuyên gia</h1>
      <p className="intro">Vui lòng thử lại sau ít phút.</p>
      <button className="button" type="button" onClick={reset}>
        Thử lại
      </button>
    </main>
  );
}

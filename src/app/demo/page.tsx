import Link from "next/link";
export default function DemoNotice() {
  return (
    <main className="wrap section notice-page">
      <div className="eyebrow">BẢN DEMO</div>
      <h1>Lịch hẹn chưa khả dụng.</h1>
      <p className="intro">
        Bản xem trước chưa kết nối cơ sở dữ liệu. Bạn vẫn có thể khám phá hồ sơ và dịch vụ minh họa.
      </p>
      <Link href="/experts" className="button">
        Khám phá chuyên gia ↗
      </Link>
    </main>
  );
}

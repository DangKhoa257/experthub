import Link from "next/link";
export default function DemoNotice() {
  return (
    <main className="wrap section notice-page">
      <div className="eyebrow">BẢN DEMO</div>
      <h1>Lịch hẹn chưa khả dụng.</h1>
      <p className="intro">
        ExpertHub hiện chỉ cho phép khám phá hồ sơ và dịch vụ minh họa. Tính năng đặt lịch sẽ được
        phát triển ở giai đoạn tiếp theo.
      </p>
      <Link href="/experts" className="button">
        Khám phá chuyên gia ↗
      </Link>
    </main>
  );
}

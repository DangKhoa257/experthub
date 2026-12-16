import Link from "next/link";
import { PortfolioDemo } from "@/components/portfolio-demo";

export default function DemoPage() {
  return (
    <main className="wrap section notice-page">
      <div className="eyebrow">BẢN DEMO</div>
      <h1>Trải nghiệm đặt lịch mẫu</h1>
      <p className="intro">
        Thử cả góc nhìn khách hàng và chuyên gia bằng dữ liệu hư cấu. Lịch, khoản thanh toán và đánh
        giá chỉ tồn tại trong trang này và sẽ mất khi tải lại. Bạn cũng có thể thử nhắn tin, nhận
        thông báo và lưu chuyên gia ngay trong phiên hư cấu.
      </p>
      <noscript>
        <style>{".portfolio-simulator{display:none}"}</style>
        <p>Vui lòng bật JavaScript để sử dụng trình mô phỏng.</p>
      </noscript>
      <PortfolioDemo />
      <Link href="/experts" className="textlink">
        Khám phá danh mục chuyên gia ↗
      </Link>
    </main>
  );
}

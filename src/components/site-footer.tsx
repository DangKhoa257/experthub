import Link from "next/link";
export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="wrap footinner">
        <Link href="/" className="logo">
          ExpertHub<span className="logo-dot">.</span>
        </Link>
        <p>
          Prototype phi thương mại · Tất cả chuyên gia, lịch hẹn và giá là dữ liệu minh họa. Không
          cung cấp dịch vụ thực tế hoặc thu tiền.
        </p>
        <span>© 2026 ExpertHub</span>
      </div>
    </footer>
  );
}

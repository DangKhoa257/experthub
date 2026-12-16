import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap section notice-page">
      <h1>Không tìm thấy trang</h1>
      <p className="intro">
        Trang này có thể đã được chuyển hoặc không khả dụng với tài khoản của bạn.
      </p>
      <Link className="button" href="/experts">
        Khám phá chuyên gia
      </Link>
    </main>
  );
}

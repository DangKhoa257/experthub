"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { SiteIcon } from "./site-icon";

const topics = {
  help: [
    "Trung tâm trợ giúp",
    "Mở hồ sơ chuyên gia, chọn dịch vụ và khung giờ GMT+7, rồi xác nhận đặt lịch demo. Vào Lịch hẹn của tôi để xem biên nhận hoặc đánh giá buổi tư vấn đã hoàn thành. Nếu được cấp vai trò chuyên gia, bạn có thể quản lý hồ sơ, dịch vụ và khung giờ từ Tài khoản. Hệ thống không thu tiền.",
  ],
  cancel: [
    "Đổi lịch & hủy lịch",
    "Mở Lịch hẹn của tôi, chọn lịch sắp tới rồi chọn Hủy lịch demo trước giờ bắt đầu. Khung giờ được mở lại nếu vẫn còn hoạt động. Để đổi lịch, hãy hủy lịch cũ rồi chọn khung giờ mới.",
  ],
  about: [
    "Về ExpertHub",
    "ExpertHub là dự án portfolio mô phỏng việc khám phá chuyên gia và tìm hiểu các buổi tư vấn 1:1.",
  ],
  terms: [
    "Điều khoản sử dụng bản demo",
    "Website dành cho mục đích trải nghiệm. Hồ sơ, mức giá và dịch vụ đều là dữ liệu minh họa.",
  ],
  privacy: [
    "Chính sách bảo mật bản demo",
    "ExpertHub dùng email, tên hiển thị và vai trò để vận hành tài khoản. Chi tiết lịch được giới hạn cho người đặt và chuyên gia được phân công. Điểm và nhận xét demo được công khai, vì vậy đừng nhập thông tin cá nhân.",
  ],
} as const;

const email = "khoanox20507@gmail.com";
const socials = [
  ["facebook", "Facebook"],
  ["github", "GitHub"],
  ["linkedin", "LinkedIn"],
  ["instagram", "Instagram"],
] as const;

export function SiteFooter() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [topic, setTopic] = useState<keyof typeof topics>("help");

  function showTopic(nextTopic: keyof typeof topics) {
    setTopic(nextTopic);
    dialog.current?.showModal();
  }

  return (
    <footer className="footer">
      <div className="wrap footer-main">
        <div className="footer-brand">
          <Link href="/" className="logo" aria-label="ExpertHub trang chủ">
            <span className="mark" aria-hidden="true">
              ✳
            </span>
            ExpertHub<span className="logo-dot">.</span>
          </Link>
          <p>
            Gặp đúng người, đi xa hơn.
            <br />
            Khám phá chuyên gia và kết nối qua những cuộc trò chuyện 1:1.
          </p>
        </div>
        <div>
          <h3>Hỗ trợ khách hàng</h3>
          <nav className="footer-nav" aria-label="Hỗ trợ khách hàng">
            <button type="button" onClick={() => showTopic("help")}>
              Trung tâm trợ giúp
            </button>
            <Link href="/#how">Hướng dẫn đặt lịch</Link>
            <button type="button" onClick={() => showTopic("cancel")}>
              Đổi lịch &amp; hủy lịch
            </button>
            <a href={`mailto:${email}?subject=${encodeURIComponent("ExpertHub - Hỗ trợ")}`}>
              Liên hệ hỗ trợ
            </a>
          </nav>
        </div>
        <div>
          <h3>Về ExpertHub</h3>
          <nav className="footer-nav" aria-label="Về ExpertHub">
            <button type="button" onClick={() => showTopic("about")}>
              Giới thiệu
            </button>
            <Link href="/experts">Khám phá chuyên gia</Link>
            <Link href="/#how">Cách hoạt động</Link>
            <button type="button" onClick={() => showTopic("terms")}>
              Điều khoản sử dụng
            </button>
            <button type="button" onClick={() => showTopic("privacy")}>
              Chính sách bảo mật
            </button>
          </nav>
        </div>
        <div className="footer-contact">
          <h3>Kết nối &amp; liên hệ</h3>
          <div className="footer-socials">
            {socials.map(([icon, name]) =>
              icon === "github" ? (
                <a
                  className="footer-social"
                  key={icon}
                  href="https://github.com/DangKhoa257"
                  aria-label={name}
                  title={name}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <SiteIcon name={icon} size={18} />
                </a>
              ) : (
                <span
                  className={`footer-social social-unlinked${icon === "instagram" ? " ig" : ""}`}
                  key={icon}
                  role="img"
                  aria-label={`${name} — chưa cập nhật liên kết`}
                  title={`${name} — chưa cập nhật liên kết`}
                >
                  <SiteIcon name={icon} size={18} />
                </span>
              ),
            )}
          </div>
          <a className="footer-email" href={`mailto:${email}`}>
            <SiteIcon name="mail" size={15} />
            {email}
          </a>
          <p>Liên hệ về dự án &amp; góp ý sản phẩm.</p>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <p>
          © 2026 ExpertHub. Dự án portfolio phi thương mại. Hồ sơ, giá và lịch hẹn chỉ là dữ liệu
          minh họa.
        </p>
        <p className="credit">
          Phát triển bởi <strong>Đỗ Nguyễn Đăng Khoa</strong>
        </p>
      </div>
      <dialog ref={dialog} aria-labelledby="footer-topic-title" className="footer-dialog">
        <div className="modalhead">
          <h2 id="footer-topic-title">{topics[topic][0]}</h2>
          <button
            type="button"
            className="close"
            aria-label="Đóng"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <p>{topics[topic][1]}</p>
      </dialog>
    </footer>
  );
}

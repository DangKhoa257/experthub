"use client";
import { useI18n } from "@/components/locale";

import Link from "@/components/locale";
import { useRef, useState } from "react";
import { SiteIcon } from "./site-icon";
import { Brand } from "./brand";

const topics = {
  help: [
    "Trung tâm trợ giúp",
    "Mở hồ sơ chuyên gia, chọn dịch vụ và khung giờ GMT+7, rồi xác nhận đặt lịch demo. Vào Lịch hẹn của tôi để xem biên nhận hoặc đánh giá buổi tư vấn đã hoàn thành. Nếu được cấp vai trò chuyên gia, bạn có thể quản lý hồ sơ, dịch vụ và khung giờ từ Tài khoản. Hệ thống không thu tiền.",
  ],
  cancel: [
    "Đổi lịch & hủy lịch",
    "Mở Lịch hẹn của tôi, chọn lịch sắp tới rồi mở mục Hủy lịch hẹn và xác nhận trước giờ bắt đầu. Khung giờ được mở lại nếu vẫn còn hoạt động. Để đổi lịch, hãy hủy lịch cũ rồi chọn khung giờ mới.",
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
  ["facebook", "Facebook", "https://www.facebook.com/dndkhoa20507"],
  ["github", "GitHub", "https://github.com/DangKhoa257"],
  ["linkedin", "LinkedIn", "https://www.linkedin.com/in/do-nguyen-dang-khoa/"],
  ["instagram", "Instagram", "https://www.instagram.com/dnd205_khoa/"],
] as const;

export function SiteFooter() {
  const { t } = useI18n();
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
          <Brand />
          <p>
            {t("Gặp đúng người, đi xa hơn.")}
            <br />
            {t("Khám phá chuyên gia và kết nối qua những cuộc trò chuyện 1:1.")}
          </p>
        </div>
        <div>
          <h3>{t("Hỗ trợ khách hàng")}</h3>
          <nav className="footer-nav" aria-label={t("Hỗ trợ khách hàng")}>
            <button type="button" onClick={() => showTopic("help")}>
              {t("Trung tâm trợ giúp")}
            </button>
            <Link href="/#how">{t("Hướng dẫn đặt lịch")}</Link>
            <Link href="/demo">{t("Trải nghiệm đặt lịch mẫu")}</Link>
            <button type="button" onClick={() => showTopic("cancel")}>
              {t("Đổi lịch & hủy lịch")}
            </button>
            <a href={`mailto:${email}?subject=${encodeURIComponent(t("ExpertHub - Hỗ trợ"))}`}>
              {t("Liên hệ hỗ trợ")}
            </a>
          </nav>
        </div>
        <div>
          <h3>{t("Về ExpertHub")}</h3>
          <nav className="footer-nav" aria-label={t("Về ExpertHub")}>
            <button type="button" onClick={() => showTopic("about")}>
              {t("Giới thiệu")}
            </button>
            <Link href="/experts">{t("Khám phá chuyên gia")}</Link>
            <Link href="/#how">{t("Cách hoạt động")}</Link>
            <button type="button" onClick={() => showTopic("terms")}>
              {t("Điều khoản sử dụng")}
            </button>
            <button type="button" onClick={() => showTopic("privacy")}>
              {t("Chính sách bảo mật")}
            </button>
          </nav>
        </div>
        <div className="footer-contact">
          <h3>{t("Kết nối & liên hệ")}</h3>
          <div className="footer-socials">
            {socials.map(([icon, name, href]) => (
              <a
                className="footer-social"
                key={icon}
                href={href}
                aria-label={t("{v1} (mở thẻ mới)", { v1: name })}
                title={name}
                target="_blank"
                rel="noopener noreferrer"
              >
                <SiteIcon name={icon} size={18} />
              </a>
            ))}
          </div>
          <a className="footer-email" href={`mailto:${email}`}>
            <SiteIcon name="mail" size={15} />
            {email}
          </a>
          <p>{t("Liên hệ về dự án & góp ý sản phẩm.")}</p>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <p>
          {t(
            "© 2026 ExpertHub. Dự án portfolio phi thương mại. Hồ sơ, giá và lịch hẹn chỉ là dữ liệu minh họa.",
          )}
        </p>
        <p className="credit">
          {t("Phát triển bởi") + " "}
          <strong>{t("Đỗ Nguyễn Đăng Khoa")}</strong>
        </p>
      </div>
      <dialog ref={dialog} aria-labelledby="footer-topic-title" className="footer-dialog">
        <div className="modalhead">
          <h2 id="footer-topic-title">{t(topics[topic][0])}</h2>
          <button
            type="button"
            className="close"
            aria-label={t("Đóng")}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <p>{t(topics[topic][1])}</p>
      </dialog>
    </footer>
  );
}

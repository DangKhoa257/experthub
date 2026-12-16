"use client";
import { useI18n } from "@/components/locale";

import { useState } from "react";
import { EngagementIcon } from "./engagement-icons";

const services = [
  { name: "Rà soát mục tiêu nghề nghiệp", terms: "30 phút · 200.000 ₫" },
  { name: "Lập kế hoạch chuyển ngành", terms: "60 phút · 350.000 ₫" },
];
const times = ["09:00", "14:00"];
type Booking = {
  service: number;
  time: string;
  status: "confirmed" | "completed" | "cancelled";
  rating?: string;
};
type DemoRole = "customer" | "expert";
type DemoNotice = { text: string; recipient: DemoRole; read: boolean };

export function PortfolioDemo() {
  const { t } = useI18n();
  const [role, setRole] = useState<DemoRole>("customer");
  const [service, setService] = useState<number | null>(null);
  const [time, setTime] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [closed, setClosed] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState("");
  const [chat, setChat] = useState<{ role: DemoRole; text: string }[]>([]);
  const [notices, setNotices] = useState<DemoNotice[]>([]);
  const otherRole = role === "customer" ? "expert" : "customer";
  const roleNotices = notices.filter((notice) => notice.recipient === role);
  const step = service === null ? 0 : time ? 2 : 1;
  const resolved = booking && booking.status !== "confirmed";

  function startOver() {
    setBooking(null);
    setService(null);
    setTime("");
    setChat([]);
    setDraft("");
    setMessage(t("Bạn có thể bắt đầu một lượt đặt mới."));
  }

  function notify(recipient: DemoRole, text: string) {
    setNotices((entries) => [...entries.slice(-29), { text, recipient, read: false }]);
  }

  return (
    <section className="dashboard-panel portfolio-simulator" aria-label={t("Trình mô phỏng")}>
      <div className="dashboard-nav" role="group" aria-label={t("Chọn góc nhìn")}>
        <button
          className="book"
          type="button"
          aria-pressed={role === "customer"}
          onClick={() => setRole("customer")}
        >
          {t("Khách hàng")}
        </button>
        <button
          className="book"
          type="button"
          aria-pressed={role === "expert"}
          onClick={() => setRole("expert")}
        >
          {t("Chuyên gia")}
        </button>
      </div>
      <p role="status" className="demo-status">
        {message}
      </p>
      {role === "expert" && (
        <div className="demo-actions">
          <h2>{t("Khung giờ mẫu ngày mai (GMT+7)")}</h2>
          <ul className="booking-list demo-actions">
            {times.map((option) => {
              const reserved = booking?.time === option && booking.status !== "cancelled";
              const isClosed = closed.includes(option);
              return (
                <li key={option} className="dashboard-row">
                  <span>
                    {option} · {reserved ? t("Đã đặt") : isClosed ? t("Đang tắt") : t("Còn trống")}
                  </span>
                  {!reserved && (
                    <button
                      className="book"
                      type="button"
                      onClick={() => {
                        setClosed((slots) =>
                          isClosed ? slots.filter((slot) => slot !== option) : [...slots, option],
                        );
                        if (!isClosed && time === option) setTime("");
                        setMessage(
                          t("Khung {v1} {v2} trong mô phỏng.", {
                            v1: option,
                            v2: isClosed ? "đã mở" : "đã tắt",
                          }),
                        );
                      }}
                    >
                      {isClosed ? t("Mở") : t("Tắt")} {t("Khung {v1}", { v1: option })}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {booking ? (
        <div className="demo-actions">
          <h2>{role === "customer" ? t("Biên nhận mẫu") : t("Lịch hẹn được phân công")}</h2>
          <p>
            {t(services[booking.service].name)} · {t(services[booking.service].terms)}
            {" " + t("mô phỏng")}
          </p>
          <p>
            {t("Ngày mai lúc") + " "}
            {booking.time} (GMT+7) ·{" "}
            <strong>
              {booking.status === "confirmed"
                ? t("Đã xác nhận")
                : booking.status === "completed"
                  ? t("Đã hoàn thành")
                  : t("Đã hủy")}
            </strong>
          </p>
          {booking.status === "confirmed" && (
            <button
              className="button"
              type="button"
              onClick={() => {
                setBooking({ ...booking, status: role === "customer" ? "cancelled" : "completed" });
                notify(
                  otherRole,
                  role === "customer"
                    ? t("Lịch mẫu đã được hủy")
                    : t("Buổi tư vấn mẫu đã hoàn thành"),
                );
                setMessage(
                  role === "customer"
                    ? t("Đã hủy lịch và hoàn tiền mô phỏng.")
                    : t("Đã mô phỏng buổi tư vấn kết thúc."),
                );
              }}
            >
              {role === "customer" ? t("Hủy lịch mẫu") : t("Mô phỏng buổi đã kết thúc")}
            </button>
          )}
          {role === "customer" &&
            booking.status === "completed" &&
            (booking.rating ? (
              <p>
                {t("Điểm đánh giá mẫu đã gửi ·") + " "}
                {booking.rating}/5
              </p>
            ) : (
              <form
                className="account-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const rating = String(new FormData(event.currentTarget).get("rating"));
                  setBooking({ ...booking, rating });
                  notify("expert", t("Buổi tư vấn mẫu có đánh giá mới"));
                  setMessage(t("Đã lưu điểm đánh giá trong phiên mô phỏng."));
                }}
              >
                <label>
                  {t("Điểm đánh giá mẫu")}
                  <select name="rating" defaultValue="" required>
                    <option value="" disabled>
                      {t("Chọn điểm")}
                    </option>
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <option key={rating} value={rating}>
                        {rating}/5
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button" type="submit">
                  {t("Gửi điểm đánh giá mẫu")}
                </button>
              </form>
            ))}
          {role === "customer" && resolved && (
            <button className="book" type="button" onClick={startOver}>
              {t("Đặt lượt mới")}
            </button>
          )}
        </div>
      ) : role === "expert" ? (
        <p className="dashboard-empty">
          {t("Chưa có lịch hẹn. Hãy tạo một lịch ở góc nhìn khách hàng.")}
        </p>
      ) : (
        <div className="demo-actions">
          <h2>
            {[t("1. Chọn dịch vụ mẫu"), t("2. Chọn giờ mẫu"), t("3. Xác nhận mô phỏng")][step]}
          </h2>
          {service === null ? (
            services.map((item, index) => (
              <button
                className="book"
                type="button"
                key={t(item.name)}
                onClick={() => setService(index)}
              >
                {t(item.name)} · {t(item.terms)}
              </button>
            ))
          ) : !time ? (
            <>
              <p>
                {t(services[service].name)}
                {" " + t("· Ngày mai (GMT+7)")}
              </p>
              {times
                .filter((option) => !closed.includes(option))
                .map((option) => (
                  <button
                    className="book"
                    type="button"
                    key={option}
                    onClick={() => setTime(option)}
                  >
                    {option}
                  </button>
                ))}
              {closed.length === times.length && (
                <p>{t("Chưa có giờ mẫu. Bạn có thể mở lại giờ ở góc nhìn chuyên gia.")}</p>
              )}
              <button className="book" type="button" onClick={() => setService(null)}>
                {t("Đổi dịch vụ mẫu")}
              </button>
            </>
          ) : (
            <>
              <p>
                {t(services[service].name)}
                {" " + t("· Ngày mai lúc") + " "}
                {time} (GMT+7)
              </p>
              <p>
                {t(services[service].terms)}
                {" " + t("mô phỏng · Không thu tiền.")}
              </p>
              <button
                className="button"
                type="button"
                onClick={() => {
                  setBooking({ service, time, status: "confirmed" });
                  notify("expert", t("Có lịch tư vấn mẫu mới"));
                  setMessage(t("Đã đặt lịch trong phiên mô phỏng."));
                }}
              >
                {t("Xác nhận lịch mẫu")}
              </button>
              <button className="book" type="button" onClick={() => setTime("")}>
                {t("Đổi giờ mẫu")}
              </button>
            </>
          )}
        </div>
      )}
      <section className="demo-engagement demo-actions" aria-label={t("Tương tác trong phiên mẫu")}>
        <h2>{t("Tương tác trong phiên mẫu")}</h2>
        {role === "customer" && (
          <>
            <button
              className="book demo-heart"
              type="button"
              aria-pressed={saved}
              onClick={() => setSaved(!saved)}
            >
              <EngagementIcon name="heart" />
              {" " + t("Lưu chuyên gia mẫu")}
            </button>
            {saved && <p>{t("Chuyên gia đã lưu · Minh Anh (hồ sơ hư cấu)")}</p>}
          </>
        )}
        <details className="management-item">
          <summary>
            {t("Thông báo mẫu ·") + " "}
            {roleNotices.filter((notice) => !notice.read).length}
            {" " + t("chưa đọc")}
          </summary>
          {roleNotices.length ? (
            <>
              <ul className="booking-list">
                {roleNotices.map((notice, index) => (
                  <li key={index}>
                    {notice.text}
                    {notice.read ? "" : t(" · Chưa đọc")}
                  </li>
                ))}
              </ul>
              <button
                className="book"
                type="button"
                onClick={() =>
                  setNotices((entries) =>
                    entries.map((item) =>
                      item.recipient === role ? { ...item, read: true } : item,
                    ),
                  )
                }
              >
                {t("Đánh dấu thông báo mẫu đã đọc")}
              </button>
            </>
          ) : (
            <p>{t("Chưa có thông báo mẫu.")}</p>
          )}
        </details>
        {booking ? (
          <>
            <h3>{t("Hộp thư lịch hẹn mẫu")}</h3>
            <ul className="booking-list chat-history" aria-label={t("Tin nhắn mẫu")}>
              {chat.length ? (
                chat.map((item, index) => (
                  <li
                    key={index}
                    className={`chat-message ${item.role === role ? "chat-mine" : ""}`}
                  >
                    <small>
                      {item.role === "customer" ? t("Khách hàng mẫu") : t("Chuyên gia mẫu")}
                    </small>
                    <p>{item.text}</p>
                  </li>
                ))
              ) : (
                <li>{t("Chưa có tin nhắn mẫu.")}</li>
              )}
            </ul>
            <form
              className="chat-compose"
              onSubmit={(event) => {
                event.preventDefault();
                if (!draft.trim() || chat.length >= 20) return;
                setChat((entries) => [...entries, { role, text: draft.trim() }]);
                setDraft("");
                notify(otherRole, t("Bạn nhận được tin nhắn mẫu"));
              }}
            >
              <label htmlFor="demo-chat-draft" className="sr-only">
                {t("Nội dung tin nhắn mẫu")}
              </label>
              <textarea
                id="demo-chat-draft"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={t("Nhập lời nhắn mẫu…")}
                maxLength={1000}
                rows={2}
                required
              />
              <button className="book" type="submit" disabled={!draft.trim() || chat.length >= 20}>
                {t("Gửi tin nhắn mẫu")}
              </button>
              {chat.length >= 20 && (
                <small>{t("Phiên mô phỏng hỗ trợ tối đa 20 tin nhắn mỗi lịch.")}</small>
              )}
            </form>
          </>
        ) : (
          <p>{t("Đặt một lịch mẫu để mở hộp thư.")}</p>
        )}
      </section>
    </section>
  );
}

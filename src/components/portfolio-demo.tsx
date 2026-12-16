"use client";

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
    setMessage("Bạn có thể bắt đầu một lượt đặt mới.");
  }

  function notify(recipient: DemoRole, text: string) {
    setNotices((entries) => [...entries.slice(-29), { text, recipient, read: false }]);
  }

  return (
    <section className="dashboard-panel portfolio-simulator" aria-label="Trình mô phỏng">
      <div className="dashboard-nav" role="group" aria-label="Chọn góc nhìn">
        <button
          className="book"
          type="button"
          aria-pressed={role === "customer"}
          onClick={() => setRole("customer")}
        >
          Khách hàng
        </button>
        <button
          className="book"
          type="button"
          aria-pressed={role === "expert"}
          onClick={() => setRole("expert")}
        >
          Chuyên gia
        </button>
      </div>
      <p role="status" className="demo-status">
        {message}
      </p>
      {role === "expert" && (
        <div className="demo-actions">
          <h2>Khung giờ mẫu ngày mai (GMT+7)</h2>
          <ul className="booking-list demo-actions">
            {times.map((option) => {
              const reserved = booking?.time === option && booking.status !== "cancelled";
              const isClosed = closed.includes(option);
              return (
                <li key={option} className="dashboard-row">
                  <span>
                    {option} · {reserved ? "Đã đặt" : isClosed ? "Đang tắt" : "Còn trống"}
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
                          `Khung ${option} ${isClosed ? "đã mở" : "đã tắt"} trong mô phỏng.`,
                        );
                      }}
                    >
                      {isClosed ? "Mở" : "Tắt"} khung {option}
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
          <h2>{role === "customer" ? "Biên nhận mẫu" : "Lịch hẹn được phân công"}</h2>
          <p>
            {services[booking.service].name} · {services[booking.service].terms} mô phỏng
          </p>
          <p>
            Ngày mai lúc {booking.time} (GMT+7) ·{" "}
            <strong>
              {booking.status === "confirmed"
                ? "Đã xác nhận"
                : booking.status === "completed"
                  ? "Đã hoàn thành"
                  : "Đã hủy"}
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
                  role === "customer" ? "Lịch mẫu đã được hủy" : "Buổi tư vấn mẫu đã hoàn thành",
                );
                setMessage(
                  role === "customer"
                    ? "Đã hủy lịch và hoàn tiền mô phỏng."
                    : "Đã mô phỏng buổi tư vấn kết thúc.",
                );
              }}
            >
              {role === "customer" ? "Hủy lịch mẫu" : "Mô phỏng buổi đã kết thúc"}
            </button>
          )}
          {role === "customer" &&
            booking.status === "completed" &&
            (booking.rating ? (
              <p>Điểm đánh giá mẫu đã gửi · {booking.rating}/5</p>
            ) : (
              <form
                className="account-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const rating = String(new FormData(event.currentTarget).get("rating"));
                  setBooking({ ...booking, rating });
                  notify("expert", "Buổi tư vấn mẫu có đánh giá mới");
                  setMessage("Đã lưu điểm đánh giá trong phiên mô phỏng.");
                }}
              >
                <label>
                  Điểm đánh giá mẫu
                  <select name="rating" defaultValue="" required>
                    <option value="" disabled>
                      Chọn điểm
                    </option>
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <option key={rating} value={rating}>
                        {rating}/5
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button" type="submit">
                  Gửi điểm đánh giá mẫu
                </button>
              </form>
            ))}
          {role === "customer" && resolved && (
            <button className="book" type="button" onClick={startOver}>
              Đặt lượt mới
            </button>
          )}
        </div>
      ) : role === "expert" ? (
        <p className="dashboard-empty">Chưa có lịch hẹn. Hãy tạo một lịch ở góc nhìn khách hàng.</p>
      ) : (
        <div className="demo-actions">
          <h2>{["1. Chọn dịch vụ mẫu", "2. Chọn giờ mẫu", "3. Xác nhận mô phỏng"][step]}</h2>
          {service === null ? (
            services.map((item, index) => (
              <button
                className="book"
                type="button"
                key={item.name}
                onClick={() => setService(index)}
              >
                {item.name} · {item.terms}
              </button>
            ))
          ) : !time ? (
            <>
              <p>{services[service].name} · Ngày mai (GMT+7)</p>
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
                <p>Chưa có giờ mẫu. Bạn có thể mở lại giờ ở góc nhìn chuyên gia.</p>
              )}
              <button className="book" type="button" onClick={() => setService(null)}>
                Đổi dịch vụ mẫu
              </button>
            </>
          ) : (
            <>
              <p>
                {services[service].name} · Ngày mai lúc {time} (GMT+7)
              </p>
              <p>{services[service].terms} mô phỏng · Không thu tiền.</p>
              <button
                className="button"
                type="button"
                onClick={() => {
                  setBooking({ service, time, status: "confirmed" });
                  notify("expert", "Có lịch tư vấn mẫu mới");
                  setMessage("Đã đặt lịch trong phiên mô phỏng.");
                }}
              >
                Xác nhận lịch mẫu
              </button>
              <button className="book" type="button" onClick={() => setTime("")}>
                Đổi giờ mẫu
              </button>
            </>
          )}
        </div>
      )}
      <section className="demo-engagement demo-actions" aria-label="Tương tác trong phiên mẫu">
        <h2>Tương tác trong phiên mẫu</h2>
        {role === "customer" && (
          <>
            <button
              className="book demo-heart"
              type="button"
              aria-pressed={saved}
              onClick={() => setSaved(!saved)}
            >
              <EngagementIcon name="heart" /> Lưu chuyên gia mẫu
            </button>
            {saved && <p>Chuyên gia đã lưu · Minh Anh (hồ sơ hư cấu)</p>}
          </>
        )}
        <details className="management-item">
          <summary>
            Thông báo mẫu · {roleNotices.filter((notice) => !notice.read).length} chưa đọc
          </summary>
          {roleNotices.length ? (
            <>
              <ul className="booking-list">
                {roleNotices.map((notice, index) => (
                  <li key={index}>
                    {notice.text}
                    {notice.read ? "" : " · Chưa đọc"}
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
                Đánh dấu thông báo mẫu đã đọc
              </button>
            </>
          ) : (
            <p>Chưa có thông báo mẫu.</p>
          )}
        </details>
        {booking ? (
          <>
            <h3>Hộp thư lịch hẹn mẫu</h3>
            <ul className="booking-list chat-history" aria-label="Tin nhắn mẫu">
              {chat.length ? (
                chat.map((item, index) => (
                  <li
                    key={index}
                    className={`chat-message ${item.role === role ? "chat-mine" : ""}`}
                  >
                    <small>{item.role === "customer" ? "Khách hàng mẫu" : "Chuyên gia mẫu"}</small>
                    <p>{item.text}</p>
                  </li>
                ))
              ) : (
                <li>Chưa có tin nhắn mẫu.</li>
              )}
            </ul>
            <form
              className="chat-compose"
              onSubmit={(event) => {
                event.preventDefault();
                if (!draft.trim() || chat.length >= 20) return;
                setChat((entries) => [...entries, { role, text: draft.trim() }]);
                setDraft("");
                notify(otherRole, "Bạn nhận được tin nhắn mẫu");
              }}
            >
              <label htmlFor="demo-chat-draft" className="sr-only">
                Nội dung tin nhắn mẫu
              </label>
              <textarea
                id="demo-chat-draft"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Nhập lời nhắn mẫu…"
                maxLength={1000}
                rows={2}
                required
              />
              <button className="book" type="submit" disabled={!draft.trim() || chat.length >= 20}>
                Gửi tin nhắn mẫu
              </button>
              {chat.length >= 20 && (
                <small>Phiên mô phỏng hỗ trợ tối đa 20 tin nhắn mỗi lịch.</small>
              )}
            </form>
          </>
        ) : (
          <p>Đặt một lịch mẫu để mở hộp thư.</p>
        )}
      </section>
    </section>
  );
}

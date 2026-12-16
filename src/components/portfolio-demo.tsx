"use client";

import { useState } from "react";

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

export function PortfolioDemo() {
  const [role, setRole] = useState<"customer" | "expert">("customer");
  const [service, setService] = useState<number | null>(null);
  const [time, setTime] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [closed, setClosed] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const step = service === null ? 0 : time ? 2 : 1;
  const resolved = booking && booking.status !== "confirmed";

  function startOver() {
    setBooking(null);
    setService(null);
    setTime("");
    setMessage("Bạn có thể bắt đầu một lượt đặt mới.");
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
    </section>
  );
}

import { SiteIcon } from "./site-icon";

const benefits = [
  ["shield", "Hồ sơ rõ ràng", "Xem chuyên môn và mức giá minh họa trong từng hồ sơ."],
  ["calendar", "Chủ động lịch hẹn", "Xem trước thông tin buổi tư vấn trên trang hồ sơ."],
  ["search", "Tìm đúng chuyên gia", "Khám phá người phù hợp với nhu cầu của bạn."],
  ["clock", "Tư vấn riêng 1:1", "Xem thời lượng và nội dung của buổi tư vấn mẫu."],
];

export function Benefits() {
  return (
    <div className="strip">
      <ul className="wrap stripinner">
        {benefits.map(([icon, title, copy]) => (
          <li className="benefit" key={icon}>
            <span className="benefit-icon">
              <SiteIcon name={icon} size={23} />
            </span>
            <span className="benefit-copy">
              <strong>{title}</strong>
              <small>{copy}</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

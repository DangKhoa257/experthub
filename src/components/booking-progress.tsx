export function BookingProgress({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol className="booking-progress" aria-label="Các bước đặt lịch">
      {["Dịch vụ", "Ngày và giờ", "Xác nhận"].map((label, index) => (
        <li key={label} aria-current={index === current ? "step" : undefined}>
          <span aria-hidden="true">{index + 1}</span> {label}
        </li>
      ))}
    </ol>
  );
}

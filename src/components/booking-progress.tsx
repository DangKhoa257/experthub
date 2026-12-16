import { getI18n } from "@/lib/i18n-server";
export async function BookingProgress({ current }: { current: 0 | 1 | 2 }) {
  const { t } = await getI18n();
  return (
    <ol className="booking-progress" aria-label={t("Các bước đặt lịch")}>
      {[t("Dịch vụ"), t("Ngày và giờ"), t("Xác nhận")].map((label, index) => (
        <li key={label} aria-current={index === current ? "step" : undefined}>
          <span aria-hidden="true">{index + 1}</span> {label}
        </li>
      ))}
    </ol>
  );
}

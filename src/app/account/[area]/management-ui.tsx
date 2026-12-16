export type DashboardQuery = {
  status?: string;
  section?: string;
  experts?: string;
  reviews?: string;
  services?: string;
  slots?: string;
};

const messages = {
  saved: "Đã lưu thay đổi.",
  failed: "Chưa lưu được thay đổi. Vui lòng tải lại và thử lại.",
  invalid: "Kiểm tra các trường bắt buộc và giới hạn độ dài.",
  "invalid-slot": "Chọn thời gian trong tương lai theo giờ Việt Nam và thời lượng hợp lệ.",
  duplicate: "Bạn đã có dịch vụ cùng tên.",
  overlap: "Khung giờ này trùng với một khung đang mở.",
  reserved: "Khung giờ đã được đặt. Thay đổi chưa được lưu.",
} as const;

export async function ManagementNotice({
  query,
  section,
}: {
  query: DashboardQuery;
  section: string;
}) {
  const { status } = query;
  if (query.section !== section || !status || !Object.hasOwn(messages, status)) return null;
  const { t } = await getI18n();
  return (
    <p
      className={`notice ${status === "saved" ? "" : "dashboard-error"}`}
      role={status === "saved" ? "status" : "alert"}
    >
      {t(messages[status as keyof typeof messages])}
    </p>
  );
}
import { getI18n } from "@/lib/i18n-server";

import { getI18n } from "@/lib/i18n-server";
export default async function InboxLoading() {
  const { t } = await getI18n();
  return (
    <main className="wrap section dashboard" aria-busy="true">
      <h1>{t("Hộp thư")}</h1>
      <p role="status">{t("Đang tải cuộc trò chuyện…")}</p>
      <div className="conversation-layout" aria-hidden="true">
        <div className="dashboard-panel engagement-skeleton" />
        <div className="dashboard-panel engagement-skeleton" />
      </div>
    </main>
  );
}

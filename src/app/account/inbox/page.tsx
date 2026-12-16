import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { ConversationInbox } from "@/components/conversation-inbox";
import { inboxRows } from "../engagement/actions";

export default async function Inbox({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { t } = await getI18n();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const rows = await inboxRows(query, 0);
  return (
    <main className="wrap section dashboard">
      <Link href="/account" className="textlink">
        {t("← Tài khoản")}
      </Link>
      <h1>{t("Hộp thư")}</h1>
      <p>{t("Tin nhắn riêng giữa khách hàng và chuyên gia phụ trách lịch hẹn.")}</p>
      <div className="conversation-layout">
        <ConversationInbox key={query} initial={rows} query={query} />
        <div className="dashboard-panel conversation-empty">
          <p>{t("Chọn một lịch hẹn để xem cuộc trò chuyện.")}</p>
        </div>
      </div>
    </main>
  );
}

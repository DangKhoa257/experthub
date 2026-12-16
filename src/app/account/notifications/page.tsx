import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { Notifications } from "@/components/notification-center";
import { requireAccount } from "@/lib/supabase/account";
import { loadNotices } from "@/lib/supabase/engagement";

export default async function NotificationPage() {
  const { t } = await getI18n();
  const { client } = await requireAccount();
  const notices = await loadNotices(client);
  return (
    <main className="wrap section dashboard">
      <Link href="/account" className="textlink">
        {t("← Tài khoản")}
      </Link>
      <h1>{t("Thông báo")}</h1>
      <section className="dashboard-panel" aria-label={t("Thông báo lịch hẹn")}>
        <Notifications initial={notices} />
      </section>
    </main>
  );
}

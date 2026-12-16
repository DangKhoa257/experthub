import Link from "next/link";
import { Notifications } from "@/components/notification-center";
import { requireAccount } from "@/lib/supabase/account";
import { loadNotices } from "@/lib/supabase/engagement";

export default async function NotificationPage() {
  const { client } = await requireAccount();
  const notices = await loadNotices(client);
  return (
    <main className="wrap section dashboard">
      <Link href="/account" className="textlink">
        ← Tài khoản
      </Link>
      <h1>Thông báo</h1>
      <section className="dashboard-panel" aria-label="Thông báo lịch hẹn">
        <Notifications initial={notices} />
      </section>
    </main>
  );
}

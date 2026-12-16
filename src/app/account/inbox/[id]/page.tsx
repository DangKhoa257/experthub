import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { notFound } from "next/navigation";
import { uuid } from "@/lib/booking";
import { requireAccount } from "@/lib/supabase/account";
import { loadMessages } from "@/lib/supabase/engagement";
import { ConversationChat } from "@/components/conversation-chat";
import { ConversationInbox } from "@/components/conversation-inbox";

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { t } = await getI18n();
  const { id } = await params;
  if (!uuid(id)) notFound();
  const { client, user } = await requireAccount();
  const [thread, list, history] = await Promise.all([
    client.rpc("engagement_inbox", { p_booking: id }),
    client.rpc("engagement_inbox"),
    loadMessages(client, id),
  ]);
  if (thread.error || list.error) throw new Error("Unable to load booking conversation.");
  if (!thread.data[0]) notFound();
  return (
    <main className="wrap section dashboard">
      <Link href="/account/inbox" className="textlink">
        {t("← Tất cả cuộc trò chuyện")}
      </Link>
      <h1>{t("Hộp thư")}</h1>
      <div className="conversation-layout conversation-active">
        <ConversationInbox initial={list.data} selected={id} />
        <ConversationChat key={id} thread={thread.data[0]} initial={history} actor={user.id} />
      </div>
    </main>
  );
}

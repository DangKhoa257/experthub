import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { ExpertCard } from "@/components/expert-card";
import { FavoriteList } from "@/components/favorite-list";
import { requireAccount } from "@/lib/supabase/account";
import { loadCatalog } from "@/lib/supabase/catalog";

export default async function FavoritesPage() {
  const { t } = await getI18n();
  const { client } = await requireAccount();
  const [catalog, saved] = await Promise.all([
    loadCatalog(),
    client
      .from("favorite_experts")
      .select("expert_id")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (saved.error) throw new Error("Unable to load favorites.");
  const byId = new Map(catalog.map((expert) => [expert.id, expert]));
  const items = saved.data.flatMap(({ expert_id }) => {
    const expert = byId.get(expert_id);
    return expert ? [{ id: expert_id, card: <ExpertCard expert={expert} /> }] : [];
  });
  return (
    <main className="wrap section dashboard">
      <Link className="textlink" href="/account">
        {t("← Tài khoản")}
      </Link>
      <h1>{t("Chuyên gia đã lưu")}</h1>
      <FavoriteList items={items} />
    </main>
  );
}

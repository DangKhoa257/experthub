import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { ProfileSkeleton } from "@/components/route-skeleton";

export default async function ProfileLoading() {
  const { t } = await getI18n();
  return (
    <>
      <noscript>
        <style>{`
          main[data-profile-loading] { display: none; }
          @layer theme {
            body > div[hidden]:has(> main.detail, > main.notice-page) { display: block !important; }
          }
          body:has(main.detail, main.notice-page) .profile-noscript { display: none; }
        `}</style>
        <main className="wrap section profile-noscript">
          <h1>{t("Hồ sơ chuyên gia")}</h1>
          <p>{t("Nếu hồ sơ không xuất hiện, hãy quay lại danh mục để tìm chuyên gia.")}</p>
          <Link className="textlink" href="/experts" prefetch={false}>
            {t("← Tất cả chuyên gia")}
          </Link>
        </main>
      </noscript>
      <ProfileSkeleton />
    </>
  );
}

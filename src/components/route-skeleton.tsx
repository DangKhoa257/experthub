import { getI18n } from "@/lib/i18n-server";
export async function ProfileSkeleton() {
  const { t } = await getI18n();
  return (
    <main className="wrap section route-skeleton" data-profile-loading="true" aria-busy="true">
      <div className="route-progress" aria-hidden="true" />
      <span className="sr-only" role="status">
        {t("Đang tải hồ sơ chuyên gia")}
      </span>
      <div className="skeleton-line skeleton-short" aria-hidden="true" />
      <div className="detail-layout" aria-hidden="true">
        <div className="skeleton-panel">
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line" />
          <div className="skeleton-line skeleton-short" />
        </div>
        <div className="skeleton-panel">
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line" />
          <div className="skeleton-line skeleton-short" />
        </div>
      </div>
    </main>
  );
}

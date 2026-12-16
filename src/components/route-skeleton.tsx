export function RouteSkeleton({ profile = false }: { profile?: boolean }) {
  return (
    <main
      className="wrap section route-skeleton"
      data-profile-loading={profile || undefined}
      aria-busy="true"
    >
      <div className="route-progress" aria-hidden="true" />
      <span className="sr-only" role="status">
        {profile ? "Đang tải hồ sơ chuyên gia" : "Đang tải danh mục chuyên gia"}
      </span>
      <div className="skeleton-line skeleton-short" aria-hidden="true" />
      <div className={profile ? "detail-layout" : "catalog-layout"} aria-hidden="true">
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

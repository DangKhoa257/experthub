import { ProfileSkeleton } from "@/components/route-skeleton";

export default function ProfileLoading() {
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
          <h1>Hồ sơ chuyên gia</h1>
          <p>Nếu hồ sơ không xuất hiện, hãy quay lại danh mục để tìm chuyên gia.</p>
          <a className="textlink" href="/experts">
            ← Tất cả chuyên gia
          </a>
        </main>
      </noscript>
      <ProfileSkeleton />
    </>
  );
}

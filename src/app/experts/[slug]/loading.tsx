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
        `}</style>
      </noscript>
      <ProfileSkeleton />
    </>
  );
}

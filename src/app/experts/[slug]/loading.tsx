import { ProfileSkeleton } from "@/components/route-skeleton";

export default function ProfileLoading() {
  return (
    <>
      <noscript>
        <style>{`
          main[data-profile-loading] { display: none; }
          div[hidden]:has(> main.detail, > main.notice-page) { display: contents; }
        `}</style>
      </noscript>
      <ProfileSkeleton />
    </>
  );
}

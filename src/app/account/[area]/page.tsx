import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAccount, roleNames } from "@/lib/supabase/account";

export default async function RoleArea({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  if (area !== "expert" && area !== "admin") notFound();
  const { role } = await requireAccount();
  if (area !== role) redirect("/account?status=forbidden");

  return (
    <main className="wrap section account-page">
      <section className="account-panel">
        <h1>{roleNames[role]}</h1>
        <p>Vai trò {roleNames[role].toLocaleLowerCase("vi")} đã được cấp cho tài khoản của bạn.</p>
        <div className="account-links">
          <Link href="/account">Về tài khoản</Link>
        </div>
      </section>
    </main>
  );
}

import Link from "next/link";
import { logout } from "@/app/auth/actions";
import { requireAccount, roleNames } from "@/lib/supabase/account";
import { updateProfile } from "./actions";

const messages = {
  saved: "Đã lưu hồ sơ.",
  password: "Đã cập nhật mật khẩu.",
  invalid: "Tên hiển thị cần từ 1 đến 80 ký tự.",
  failed: "Chưa thực hiện được yêu cầu. Vui lòng thử lại.",
  forbidden: "Tài khoản của bạn không có quyền truy cập khu vực này.",
} as const;

export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { client, user, role } = await requireAccount();
  const { data: profile, error } = await client
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();
  if (error || !profile) throw new Error("Unable to load account profile.");
  const { status } = await searchParams;
  const message =
    status && Object.hasOwn(messages, status) ? messages[status as keyof typeof messages] : null;

  return (
    <main className="wrap section account-page">
      <section className="account-panel">
        <div className="eyebrow">{roleNames[role]}</div>
        <h1>Tài khoản của bạn</h1>
        <p>{user.email}</p>
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
        <form className="account-form" action={updateProfile}>
          <label>
            Tên hiển thị
            <input
              name="display_name"
              defaultValue={profile.display_name}
              autoComplete="nickname"
              maxLength={80}
              required
            />
          </label>
          <button className="button" type="submit">
            Lưu hồ sơ
          </button>
        </form>
        <div className="account-links">
          <Link href="/bookings">
            {role === "expert" ? "Lịch được phân công" : "Lịch hẹn của tôi"}
          </Link>
          <Link href="/auth/password">Đổi mật khẩu</Link>
          {role === "expert" && <Link href="/account/expert">Quyền chuyên gia</Link>}
          {role === "admin" && <Link href="/account/admin">Quyền quản trị</Link>}
          <form action={logout}>
            <button type="submit">Đăng xuất</button>
          </form>
        </div>
      </section>
    </main>
  );
}

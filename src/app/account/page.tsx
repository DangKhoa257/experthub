import Link from "next/link";
import { logout } from "@/app/auth/actions";
import { DashboardSection } from "@/components/dashboard";
import { DashboardSubmit } from "@/components/dashboard-submit";
import { appointment } from "@/lib/booking";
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
  const [{ data: profile, error }, next] = await Promise.all([
    client.from("profiles").select("display_name").eq("id", user.id).single(),
    role === "customer"
      ? client
          .from("bookings")
          .select("id,expert_name,service_title,starts_at,ends_at")
          .eq("status", "confirmed")
          .gt("starts_at", new Date().toISOString())
          .order("starts_at")
          .limit(1)
          .maybeSingle()
      : null,
  ]);
  if (error || !profile) throw new Error("Unable to load account profile.");
  if (next?.error) throw new Error("Unable to load next appointment.");
  const { status } = await searchParams;
  const message =
    status && Object.hasOwn(messages, status) ? messages[status as keyof typeof messages] : null;

  return (
    <main className="wrap section dashboard">
      <div className="dashboard-head">
        <div className="eyebrow">{roleNames[role]}</div>
        <h1>Tài khoản của bạn</h1>
        <p>
          Xin chào, <strong>{profile.display_name}</strong>.
        </p>
        <nav className="dashboard-nav" aria-label="Các mục tài khoản">
          {role === "customer" && <Link href="/bookings">Lịch hẹn của tôi</Link>}
          {role === "expert" && <Link href="/account/expert">Bảng điều khiển chuyên gia</Link>}
          {role === "admin" && <Link href="/account/admin">Bảng điều khiển quản trị</Link>}
          <a href="#settings">Cài đặt tài khoản</a>
          <Link href="/account/inbox">Hộp thư</Link>
          <Link href="/account/notifications">Thông báo</Link>
          <Link href="/account/favorites">Chuyên gia đã lưu</Link>
        </nav>
      </div>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      {role === "customer" && (
        <DashboardSection id="next-booking" title="Lịch hẹn gần nhất sắp tới">
          {next?.data ? (
            <div className="dashboard-row">
              <div>
                <strong>
                  {next.data.expert_name} · {next.data.service_title}
                </strong>
                <p>{appointment(next.data.starts_at, next.data.ends_at)}</p>
              </div>
              <Link className="book" href={`/bookings/${next.data.id}`}>
                Xem chi tiết
              </Link>
            </div>
          ) : (
            <p className="dashboard-empty">
              Bạn chưa có lịch hẹn sắp tới.{" "}
              <Link className="textlink" href="/experts">
                Tìm chuyên gia
              </Link>
            </p>
          )}
          <Link href="/bookings" className="textlink">
            Xem lịch hẹn và lịch sử
          </Link>
        </DashboardSection>
      )}
      <DashboardSection id="settings" title="Cài đặt tài khoản">
        <p>
          Email đăng nhập · <strong>{user.email}</strong>
        </p>
        <form className="account-form" action={updateProfile}>
          <label>
            Tên hiển thị
            <input
              name="display_name"
              defaultValue={profile.display_name}
              autoComplete="nickname"
              maxLength={80}
              aria-describedby="display-name-help"
              required
            />
          </label>
          <small id="display-name-help">Tối đa 80 ký tự.</small>
          <DashboardSubmit>Lưu hồ sơ</DashboardSubmit>
        </form>
        <div className="account-links">
          <Link href="/auth/password">Đổi mật khẩu</Link>
          <form action={logout}>
            <DashboardSubmit className="book" pendingText="Đang đăng xuất…">
              Đăng xuất
            </DashboardSubmit>
          </form>
        </div>
      </DashboardSection>
    </main>
  );
}

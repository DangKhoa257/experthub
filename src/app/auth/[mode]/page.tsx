import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { reviewerOnly, supabaseConfig } from "@/lib/supabase/config";
import { currentUser } from "@/lib/supabase/server";
import { safeCheckoutReturn } from "@/lib/booking";
import { login, recover, register, updatePassword } from "../actions";

const modes = {
  login: { title: "Đăng nhập", action: login },
  register: { title: "Tạo tài khoản", action: register },
  recover: { title: "Khôi phục mật khẩu", action: recover },
  password: { title: "Đặt mật khẩu mới", action: updatePassword },
} as const;

const messages = {
  invalid: "Vui lòng kiểm tra thông tin đã nhập.",
  email: "Nếu địa chỉ email đủ điều kiện, ExpertHub sẽ gửi hướng dẫn. Hãy kiểm tra hộp thư.",
  failed: "Chưa thực hiện được yêu cầu. Vui lòng thử lại.",
  credentials: "Không đăng nhập được. Hãy kiểm tra mật khẩu và xác minh email.",
  link: "Liên kết không hợp lệ hoặc đã hết hạn. Hãy yêu cầu một liên kết mới.",
  unavailable: "Tính năng tài khoản chưa được cấu hình trong bản xem trước này.",
} as const;

export default async function AuthPage({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ status?: string; next?: string }>;
}) {
  const { mode } = await params;
  if (!Object.hasOwn(modes, mode)) notFound();
  const { title, action } = modes[mode as keyof typeof modes];
  const { status, next } = await searchParams;
  const checkout = mode === "login" ? safeCheckoutReturn(next) : null;
  const enabled = Boolean(supabaseConfig());
  const restricted = reviewerOnly();
  const user = enabled ? await currentUser() : null;
  if (enabled && mode === "password" && !user) redirect("/auth/login");
  if (user && mode !== "password") redirect(checkout ?? "/account");
  const message =
    status && Object.hasOwn(messages, status) ? messages[status as keyof typeof messages] : null;
  return (
    <main className="wrap section account-page">
      <section className="account-panel">
        <div className="eyebrow">Tài khoản ExpertHub</div>
        <h1>{title}</h1>
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
        {enabled && restricted && (mode === "register" || mode === "recover") ? (
          <p className="notice">
            Tài khoản demo do chủ dự án cấp riêng. Hãy liên hệ hỗ trợ để được cấp hoặc đặt lại tài
            khoản.
          </p>
        ) : enabled ? (
          <form className="account-form" action={action}>
            {checkout && <input type="hidden" name="next" value={checkout} />}
            {mode !== "password" && (
              <label>
                Email{" "}
                <input name="email" type="email" autoComplete="email" maxLength={254} required />
              </label>
            )}
            {mode !== "recover" && (
              <label>
                Mật khẩu{mode === "password" ? " mới" : ""}
                <input
                  name="password"
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={mode === "login" ? undefined : 10}
                  maxLength={72}
                  required
                />
              </label>
            )}
            {mode === "password" && (
              <label>
                Xác nhận mật khẩu
                <input
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={10}
                  maxLength={72}
                  required
                />
              </label>
            )}
            <button className="button" type="submit">
              {mode === "recover" ? "Gửi hướng dẫn" : title}
            </button>
          </form>
        ) : (
          <p>Tính năng tài khoản chưa được cấu hình. Bạn vẫn có thể khám phá danh mục demo.</p>
        )}
        {enabled && mode === "login" && !restricted && (
          <div className="account-links">
            <Link href="/auth/register">Tạo tài khoản</Link>
            <Link href="/auth/recover">Quên mật khẩu?</Link>
          </div>
        )}
        {enabled && mode === "login" && restricted && (
          <p className="notice">Đăng nhập bằng tài khoản demo đã được cấp riêng.</p>
        )}
        {enabled && (mode === "register" || mode === "recover") && (
          <div className="account-links">
            <Link href="/auth/login">Quay lại đăng nhập</Link>
          </div>
        )}
        {!enabled && (
          <div className="account-links">
            <Link href="/experts">Khám phá chuyên gia</Link>
          </div>
        )}
      </section>
    </main>
  );
}

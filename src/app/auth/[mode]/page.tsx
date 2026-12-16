import { localRedirect } from "@/lib/i18n-server";
import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { notFound } from "next/navigation";
import { registrationCaptchaKey, reviewerOnly, supabaseConfig } from "@/lib/supabase/config";
import { currentUser } from "@/lib/supabase/server";
import { safeCheckoutReturn } from "@/lib/booking";
import { DashboardSubmit } from "@/components/dashboard-submit";
import { AuthCaptcha } from "@/components/auth-captcha";
import { PasswordField } from "@/components/password-field";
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
  weak: "Mật khẩu mới cần ít nhất 10 ký tự và không quá 72 byte.",
  mismatch: "Mật khẩu xác nhận chưa khớp. Hãy nhập lại hai ô mật khẩu.",
  rate: "Có quá nhiều lượt thử. Hãy đợi vài phút rồi đăng nhập lại.",
  captcha: "Hãy hoàn tất bước xác minh bảo mật và gửi lại biểu mẫu.",
} as const;

export default async function AuthPage({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ status?: string; next?: string }>;
}) {
  const redirect: (path: string) => never = await localRedirect();
  const { t } = await getI18n();
  const { mode } = await params;
  if (!Object.hasOwn(modes, mode)) notFound();
  const { title: sourceTitle, action } = modes[mode as keyof typeof modes];
  const title = t(sourceTitle);
  const { status, next } = await searchParams;
  const checkout = mode === "login" ? safeCheckoutReturn(next) : null;
  const enabled = Boolean(supabaseConfig());
  const restricted = reviewerOnly();
  const captchaKey = mode === "password" ? undefined : registrationCaptchaKey();
  const user = enabled ? await currentUser() : null;
  if (enabled && mode === "password" && !user) redirect("/auth/login");
  if (user && mode !== "password") redirect(checkout ?? "/account");
  const message =
    status && Object.hasOwn(messages, status) ? messages[status as keyof typeof messages] : null;
  return (
    <main className="wrap section account-page">
      <section className="account-panel">
        <div className="eyebrow">{t("Tài khoản ExpertHub")}</div>
        <h1>{title}</h1>
        {message && (
          <p className="notice" role="status">
            {t(message)}
          </p>
        )}
        {enabled && restricted && (mode === "register" || mode === "recover") ? (
          <p className="notice">
            {t(
              "Tài khoản demo do chủ dự án cấp riêng. Hãy liên hệ hỗ trợ để được cấp hoặc đặt lại tài khoản.",
            )}
          </p>
        ) : enabled ? (
          <form className="account-form" action={action}>
            <noscript>
              <style>{".password-toggle{display:none}"}</style>
            </noscript>
            {checkout && <input type="hidden" name="next" value={checkout} />}
            {mode !== "password" && (
              <label>
                Email{" "}
                <input name="email" type="email" autoComplete="email" maxLength={254} required />
              </label>
            )}
            {mode !== "recover" && (
              <PasswordField
                name="password"
                label={mode === "password" ? t("Mật khẩu mới") : t("Mật khẩu")}
                isNew={mode !== "login"}
              />
            )}
            {mode === "password" && (
              <PasswordField name="confirmPassword" label={t("Xác nhận mật khẩu")} isNew />
            )}
            {captchaKey && <AuthCaptcha siteKey={captchaKey} />}
            <DashboardSubmit pendingText={t("Đang xử lý…")}>
              {mode === "recover" ? t("Gửi hướng dẫn") : title}
            </DashboardSubmit>
          </form>
        ) : (
          <p>
            {t("Tính năng tài khoản chưa được cấu hình. Bạn vẫn có thể khám phá danh mục demo.")}
          </p>
        )}
        {enabled && mode === "login" && !restricted && (
          <div className="account-links">
            <Link href="/auth/register">{t("Tạo tài khoản")}</Link>
            <Link href="/auth/recover">{t("Quên mật khẩu?")}</Link>
          </div>
        )}
        {enabled && mode === "login" && restricted && (
          <p className="notice">{t("Đăng nhập bằng tài khoản demo đã được cấp riêng.")}</p>
        )}
        {(restricted || !enabled) && mode !== "password" && (
          <div className="account-links">
            <Link href="/demo">{t("Trải nghiệm demo không cần tài khoản")}</Link>
          </div>
        )}
        {enabled && (mode === "register" || mode === "recover") && (
          <div className="account-links">
            <Link href="/auth/login">{t("Quay lại đăng nhập")}</Link>
          </div>
        )}
        {!enabled && (
          <div className="account-links">
            <Link href="/experts">{t("Khám phá chuyên gia")}</Link>
          </div>
        )}
      </section>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { verifyEmail } from "../actions";

export const metadata: Metadata = {
  referrer: "strict-origin",
  robots: { index: false, follow: false },
};

export default async function Confirm({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string }>;
}) {
  const { token_hash, type } = await searchParams;
  const valid =
    typeof token_hash === "string" &&
    /^[a-zA-Z0-9_-]{20,256}$/.test(token_hash) &&
    (type === "signup" || type === "recovery");
  return (
    <main className="wrap section account-page">
      <section className="account-panel">
        <h1>{type === "recovery" ? "Khôi phục mật khẩu" : "Xác minh email"}</h1>
        {valid ? (
          <form action={verifyEmail} className="account-form">
            <input type="hidden" name="token_hash" value={token_hash} />
            <input type="hidden" name="type" value={type} />
            <button className="button" type="submit">
              Xác nhận và tiếp tục
            </button>
          </form>
        ) : (
          <p>
            Liên kết không hợp lệ. <Link href="/auth/login">Quay lại đăng nhập</Link>
          </p>
        )}
      </section>
    </main>
  );
}

import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <main className="wrap section notice-page">
      <h1>{t("Không tìm thấy trang")}</h1>
      <p className="intro">
        {t("Trang này có thể đã được chuyển hoặc không khả dụng với tài khoản của bạn.")}
      </p>
      <Link className="button" href="/experts">
        {t("Khám phá chuyên gia")}
      </Link>
    </main>
  );
}

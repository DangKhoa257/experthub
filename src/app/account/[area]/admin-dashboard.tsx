import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { DashboardCounts, DashboardSection } from "@/components/dashboard";
import { DashboardSubmit } from "@/components/dashboard-submit";
import { bookingStatus } from "@/lib/booking";
import { money } from "@/lib/experts";
import { requireRole } from "@/lib/supabase/account";
import { moderate } from "./management-actions";
import { ManagementNotice, type DashboardQuery } from "./management-ui";

type Datum = { label: string; value: number };
type Stats = {
  counts: {
    users: number;
    experts: number;
    bookings: number;
    reviews: number;
    paid: number;
    refunded: number;
  };
  trends: Datum[];
  categories: Datum[];
  statuses: { label: keyof typeof bookingStatus; value: number }[];
  experts: { id: string; display_name: string; slug: string; published: boolean }[];
  reviews: {
    id: string;
    display_name: string;
    rating: number;
    body: string;
    published: boolean;
    created_at: string;
  }[];
};

const number = { vi: new Intl.NumberFormat("vi-VN"), en: new Intl.NumberFormat("en-US") };
const dateOptions: Intl.DateTimeFormatOptions = {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "numeric",
  month: "numeric",
};
const date = {
  vi: new Intl.DateTimeFormat("vi-VN", dateOptions),
  en: new Intl.DateTimeFormat("en-GB", dateOptions),
};
const adminPath = (experts: number, reviews: number) =>
  `/account/admin?experts=${experts}&reviews=${reviews}`;
const pageNumber = (value?: string) =>
  value && /^\d{1,7}$/.test(value) ? Math.min(1000000, Math.max(1, Number(value))) : 1;

async function Chart({
  id,
  title,
  points,
  currency = false,
}: {
  id: string;
  title: string;
  points: Datum[];
  currency?: boolean;
}) {
  const { language, t } = await getI18n();
  const max = Math.max(1, ...points.map(({ value }) => value));
  return (
    <DashboardSection id={id} title={title}>
      {!points.length && <p className="dashboard-empty">{t("Chưa có dữ liệu.")}</p>}
      <ul className="dashboard-chart">
        {points.map(({ label, value }) => (
          <li key={label}>
            <div>
              <span>{label}</span>
              <strong>{currency ? money(value, language) : number[language].format(value)}</strong>
            </div>
            <span aria-hidden="true" className="dashboard-chart-track">
              <span style={{ width: `${(value / max) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </DashboardSection>
  );
}

async function Pages({
  page,
  total,
  link,
  label,
}: {
  page: number;
  total: number;
  link: (page: number) => string;
  label: string;
}) {
  const { language, t } = await getI18n();
  const last = Math.max(1, Math.ceil(total / 20));
  if (last === 1 && page === 1) return null;
  return (
    <nav className="dashboard-nav dashboard-pagination" aria-label={label}>
      {page > 1 && <Link href={link(Math.min(last, page - 1))}>{t("← Trang trước")}</Link>}
      <span>
        {t("Trang {page} / {last}", {
          page: number[language].format(page),
          last: number[language].format(last),
        })}
      </span>
      {page < last && <Link href={link(page + 1)}>{t("Trang sau")} →</Link>}
    </nav>
  );
}

async function Publication({
  kind,
  id,
  published,
  path,
  subject,
}: {
  kind: "expert" | "review";
  id: string;
  published: boolean;
  path: string;
  subject: string;
}) {
  const { t } = await getI18n();
  const action = published ? t("Ẩn") : t("Công khai");
  return (
    <form action={moderate.bind(null, kind, id, !published, path)}>
      <DashboardSubmit className="book" label={`${action} ${subject}`}>
        {action}
      </DashboardSubmit>
    </form>
  );
}

export async function AdminDashboard({ query }: { query: DashboardQuery }) {
  const { language, t } = await getI18n();
  const client = await requireRole("admin");
  const expertsPage = pageNumber(query.experts);
  const reviewsPage = pageNumber(query.reviews);
  const path = adminPath(expertsPage, reviewsPage);
  const { data, error } = await client.rpc("admin_dashboard", {
    p_expert_page: expertsPage,
    p_review_page: reviewsPage,
  });
  if (error || !data) throw new Error("Unable to load management metrics.");
  const { counts, trends, categories, statuses, experts, reviews } = data as Stats;
  return (
    <main className="wrap section dashboard">
      <div className="dashboard-head">
        <div className="eyebrow">{t("Quản trị · Bản demo")}</div>
        <h1>{t("Bảng điều khiển quản trị")}</h1>
        <p>
          {t(
            "Số liệu tổng hợp từ bản ghi trong cơ sở dữ liệu demo. Tất cả giao dịch đều được mô phỏng.",
          )}
        </p>
        <nav className="dashboard-nav" aria-label={t("Các mục quản trị")}>
          <Link href="/account">{t("← Tài khoản")}</Link>
          <a href="#analytics">{t("Số liệu")}</a>
          <a href="#experts">{t("Hồ sơ chuyên gia")}</a>
          <a href="#reviews">{t("Đánh giá")}</a>
        </nav>
      </div>
      <DashboardCounts
        entries={[
          [t("Tài khoản"), counts.users],
          [t("Chuyên gia"), counts.experts],
          [t("Lịch hẹn"), counts.bookings],
          [t("Đánh giá"), counts.reviews],
        ]}
      />
      <section id="analytics" aria-labelledby="analytics-heading">
        <h2 id="analytics-heading">{t("Hoạt động đặt lịch demo")}</h2>
        <div className="dashboard-grid">
          <Chart
            id="trend"
            title={t("Lượt đặt 7 ngày qua (GMT+7)")}
            points={trends.map(({ label, value }) => ({
              label: date[language].format(new Date(`${label}T00:00:00+07:00`)),
              value,
            }))}
          />
          <Chart
            id="categories"
            title={t("Lịch hẹn theo lĩnh vực")}
            points={categories.map(({ label, value }) => ({ label: t(label), value }))}
          />
          <Chart
            id="statuses"
            title={t("Lịch hẹn theo trạng thái")}
            points={statuses.map(({ label, value }) => ({ label: t(bookingStatus[label]), value }))}
          />
          <Chart
            id="transactions"
            title={t("Giá trị giao dịch mô phỏng")}
            points={[
              { label: t("Đã thanh toán"), value: counts.paid },
              { label: t("Đã hoàn tiền"), value: counts.refunded },
            ]}
            currency
          />
        </div>
      </section>
      <DashboardSection id="experts" title={t("Duyệt hồ sơ chuyên gia")}>
        <ManagementNotice section="experts" query={query} />
        <p>{t("Ẩn hồ sơ sẽ dừng các lượt đặt mới. Lịch đã đặt và biên nhận vẫn được lưu.")}</p>
        {experts.length ? (
          <ul className="dashboard-list">
            {experts.map((item) => (
              <li className="dashboard-row" key={item.id}>
                <div>
                  <strong>{item.display_name}</strong>
                  <p>
                    {item.slug} ·{" "}
                    <span
                      className={`dashboard-badge ${item.published ? "confirmed" : "cancelled"}`}
                    >
                      {item.published ? t("Công khai") : t("Đang ẩn")}
                    </span>
                  </p>
                </div>
                <Publication
                  kind="expert"
                  id={item.id}
                  published={item.published}
                  path={path}
                  subject={t("hồ sơ {v1} ({v2})", { v1: item.display_name, v2: item.slug })}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="dashboard-empty">{t("Trang này chưa có hồ sơ.")}</p>
        )}
        <Pages
          page={expertsPage}
          total={counts.experts}
          link={(page) => `${adminPath(page, reviewsPage)}#experts`}
          label={t("Phân trang hồ sơ")}
        />
      </DashboardSection>
      <DashboardSection id="reviews" title={t("Duyệt đánh giá")}>
        <ManagementNotice section="reviews" query={query} />
        {reviews.length ? (
          <ul className="dashboard-list">
            {reviews.map((item, index) => (
              <li className="dashboard-row" key={item.id}>
                <div>
                  <strong>
                    {item.display_name} · {item.rating}/5
                  </strong>
                  <p>{item.body || t("Không có nhận xét.")}</p>
                  <span className={`dashboard-badge ${item.published ? "confirmed" : "cancelled"}`}>
                    {item.published ? t("Công khai") : t("Đang ẩn")}
                  </span>
                </div>
                <Publication
                  kind="review"
                  id={item.id}
                  published={item.published}
                  path={path}
                  subject={t("đánh giá {v1} của {v2} trên trang {v3}", {
                    v1: index + 1,
                    v2: item.display_name,
                    v3: reviewsPage,
                  })}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="dashboard-empty">{t("Trang này chưa có đánh giá.")}</p>
        )}
        <Pages
          page={reviewsPage}
          total={counts.reviews}
          link={(page) => `${adminPath(expertsPage, page)}#reviews`}
          label={t("Phân trang đánh giá")}
        />
      </DashboardSection>
    </main>
  );
}

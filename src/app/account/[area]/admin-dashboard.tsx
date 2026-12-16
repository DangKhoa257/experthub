import Link from "next/link";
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

const number = new Intl.NumberFormat("vi-VN");
const date = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "numeric",
  month: "numeric",
});
const adminPath = (experts: number, reviews: number) =>
  `/account/admin?experts=${experts}&reviews=${reviews}`;
const pageNumber = (value?: string) =>
  value && /^\d{1,7}$/.test(value) ? Math.min(1000000, Math.max(1, Number(value))) : 1;

function Chart({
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
  const max = Math.max(1, ...points.map(({ value }) => value));
  return (
    <DashboardSection id={id} title={title}>
      {!points.length && <p className="dashboard-empty">Chưa có dữ liệu.</p>}
      <ul className="dashboard-chart">
        {points.map(({ label, value }) => (
          <li key={label}>
            <div>
              <span>{label}</span>
              <strong>{currency ? money(value) : number.format(value)}</strong>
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

function Pages({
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
  const last = Math.max(1, Math.ceil(total / 20));
  if (last === 1 && page === 1) return null;
  return (
    <nav className="dashboard-nav dashboard-pagination" aria-label={label}>
      {page > 1 && <Link href={link(Math.min(last, page - 1))}>← Trang trước</Link>}
      <span>
        Trang {number.format(page)} / {number.format(last)}
      </span>
      {page < last && <Link href={link(page + 1)}>Trang sau →</Link>}
    </nav>
  );
}

function Publication({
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
  const action = published ? "Ẩn" : "Công khai";
  return (
    <form action={moderate.bind(null, kind, id, !published, path)}>
      <DashboardSubmit className="book" label={`${action} ${subject}`}>
        {action}
      </DashboardSubmit>
    </form>
  );
}

export async function AdminDashboard({ query }: { query: DashboardQuery }) {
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
        <div className="eyebrow">Quản trị · Bản demo</div>
        <h1>Bảng điều khiển quản trị</h1>
        <p>
          Số liệu tổng hợp từ bản ghi trong cơ sở dữ liệu demo. Tất cả giao dịch đều được mô phỏng.
        </p>
        <nav className="dashboard-nav" aria-label="Các mục quản trị">
          <Link href="/account">← Tài khoản</Link>
          <a href="#analytics">Số liệu</a>
          <a href="#experts">Hồ sơ chuyên gia</a>
          <a href="#reviews">Đánh giá</a>
        </nav>
      </div>
      <DashboardCounts
        entries={[
          ["Tài khoản", counts.users],
          ["Chuyên gia", counts.experts],
          ["Lịch hẹn", counts.bookings],
          ["Đánh giá", counts.reviews],
        ]}
      />
      <section id="analytics" aria-labelledby="analytics-heading">
        <h2 id="analytics-heading">Hoạt động đặt lịch demo</h2>
        <div className="dashboard-grid">
          <Chart
            id="trend"
            title="Lượt đặt 7 ngày qua (GMT+7)"
            points={trends.map(({ label, value }) => ({
              label: date.format(new Date(`${label}T00:00:00+07:00`)),
              value,
            }))}
          />
          <Chart id="categories" title="Lịch hẹn theo lĩnh vực" points={categories} />
          <Chart
            id="statuses"
            title="Lịch hẹn theo trạng thái"
            points={statuses.map(({ label, value }) => ({ label: bookingStatus[label], value }))}
          />
          <Chart
            id="transactions"
            title="Giá trị giao dịch mô phỏng"
            points={[
              { label: "Đã thanh toán", value: counts.paid },
              { label: "Đã hoàn tiền", value: counts.refunded },
            ]}
            currency
          />
        </div>
      </section>
      <DashboardSection id="experts" title="Duyệt hồ sơ chuyên gia">
        <ManagementNotice section="experts" query={query} />
        <p>Ẩn hồ sơ sẽ dừng các lượt đặt mới. Lịch đã đặt và biên nhận vẫn được lưu.</p>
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
                      {item.published ? "Công khai" : "Đang ẩn"}
                    </span>
                  </p>
                </div>
                <Publication
                  kind="expert"
                  id={item.id}
                  published={item.published}
                  path={path}
                  subject={`hồ sơ ${item.display_name} (${item.slug})`}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="dashboard-empty">Trang này chưa có hồ sơ.</p>
        )}
        <Pages
          page={expertsPage}
          total={counts.experts}
          link={(page) => `${adminPath(page, reviewsPage)}#experts`}
          label="Phân trang hồ sơ"
        />
      </DashboardSection>
      <DashboardSection id="reviews" title="Duyệt đánh giá">
        <ManagementNotice section="reviews" query={query} />
        {reviews.length ? (
          <ul className="dashboard-list">
            {reviews.map((item, index) => (
              <li className="dashboard-row" key={item.id}>
                <div>
                  <strong>
                    {item.display_name} · {item.rating}/5
                  </strong>
                  <p>{item.body || "Không có nhận xét."}</p>
                  <span className={`dashboard-badge ${item.published ? "confirmed" : "cancelled"}`}>
                    {item.published ? "Công khai" : "Đang ẩn"}
                  </span>
                </div>
                <Publication
                  kind="review"
                  id={item.id}
                  published={item.published}
                  path={path}
                  subject={`đánh giá ${index + 1} của ${item.display_name} trên trang ${reviewsPage}`}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="dashboard-empty">Trang này chưa có đánh giá.</p>
        )}
        <Pages
          page={reviewsPage}
          total={counts.reviews}
          link={(page) => `${adminPath(expertsPage, page)}#reviews`}
          label="Phân trang đánh giá"
        />
      </DashboardSection>
    </main>
  );
}

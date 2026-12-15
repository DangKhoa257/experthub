import Link from "next/link";
import { ExpertCard } from "@/components/expert-card";
import { categories, type CategorySlug } from "@/lib/experts";
import { type Sort } from "@/lib/filter";
import { filterCatalog } from "@/lib/catalog-filters";
import { loadCatalog, loadOpenDurations } from "@/lib/supabase/catalog";

type Params = {
  q?: string;
  category?: string;
  sort?: string;
  maxPrice?: string;
  skill?: string;
  duration?: string;
  availability?: string;
};
export default async function Catalog({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const category = categories.some((item) => item.slug === params.category)
    ? (params.category as CategorySlug)
    : "";
  const sort: Sort = params.sort === "low" || params.sort === "high" ? params.sort : "default";
  const maxPrice = typeof params.maxPrice === "string" ? Number(params.maxPrice) : undefined;
  const duration =
    params.duration === "30" || params.duration === "60" ? Number(params.duration) : undefined;
  const days =
    params.availability === "7" || params.availability === "30"
      ? Number(params.availability)
      : undefined;
  const skill = typeof params.skill === "string" ? params.skill : undefined;
  const [experts, availability] = await Promise.all([
    loadCatalog(),
    days ? loadOpenDurations(days) : undefined,
  ]);
  const rows = filterCatalog(
    experts,
    {
      query: typeof params.q === "string" ? params.q : undefined,
      category,
      sort,
      maxPrice: maxPrice && Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : undefined,
      duration,
      skill,
    },
    availability,
  );
  return (
    <main className="wrap section catalog">
      <div className="eyebrow">KHÁM PHÁ / HỒ SƠ DEMO</div>
      <h1>Gặp người phù hợp với mục tiêu của bạn.</h1>
      <p className="intro">
        Danh sách chuyên gia hư cấu để xem trước trải nghiệm ExpertHub. Tìm kiếm hiện dùng từ khóa
        thông thường.
      </p>
      <div className="catalog-layout">
        <aside className="filter-panel">
          <h2>Bộ lọc</h2>
          <form action="/experts">
            <label htmlFor="catalog-query">Từ khóa</label>
            <input
              id="catalog-query"
              name="q"
              defaultValue={typeof params.q === "string" ? params.q : ""}
              placeholder="Kỹ năng, lĩnh vực..."
            />
            <label htmlFor="catalog-category">Lĩnh vực</label>
            <select id="catalog-category" name="category" defaultValue={category}>
              <option value="">Tất cả lĩnh vực</option>
              {categories.map((item) => (
                <option value={item.slug} key={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
            <label htmlFor="catalog-skill">Kỹ năng</label>
            <input
              id="catalog-skill"
              name="skill"
              defaultValue={skill}
              placeholder="Ví dụ: Python"
            />
            <label htmlFor="catalog-duration">Thời lượng</label>
            <select id="catalog-duration" name="duration" defaultValue={duration ?? ""}>
              <option value="">Mọi thời lượng</option>
              <option value="30">30 phút</option>
              <option value="60">60 phút</option>
            </select>
            <label htmlFor="catalog-availability">Lịch trống</label>
            <select id="catalog-availability" name="availability" defaultValue={days ?? ""}>
              <option value="">Mọi lịch</option>
              <option value="7">Trong 7 ngày tới</option>
              <option value="30">Trong 30 ngày tới</option>
            </select>
            <label htmlFor="max-price">Giá tối đa</label>
            <select
              id="max-price"
              name="maxPrice"
              defaultValue={typeof params.maxPrice === "string" ? params.maxPrice : ""}
            >
              <option value="">Không giới hạn</option>
              <option value="350000">350.000đ</option>
              <option value="450000">450.000đ</option>
              <option value="550000">550.000đ</option>
            </select>
            <label htmlFor="sort">Sắp xếp</label>
            <select id="sort" name="sort" defaultValue={sort}>
              <option value="default">Mặc định</option>
              <option value="low">Giá thấp đến cao</option>
              <option value="high">Giá cao đến thấp</option>
            </select>
            <div className="filter-actions">
              <button className="button" type="submit">
                Áp dụng
              </button>
              <Link href="/experts" className="textlink">
                Xóa lọc
              </Link>
            </div>
          </form>
        </aside>
        <section aria-label="Kết quả tìm kiếm">
          <div className="result-meta">
            <strong>{rows.length} hồ sơ minh họa</strong>
            <span>Giá và dịch vụ chỉ để xem trước</span>
          </div>
          {rows.length ? (
            <div className="expertgrid catalog-grid">
              {rows.map((expert) => (
                <ExpertCard expert={expert} key={expert.slug} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h2>Chưa có hồ sơ phù hợp</h2>
              <p>Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.</p>
              <Link href="/experts" className="button outline">
                Xem tất cả chuyên gia
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

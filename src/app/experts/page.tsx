import Link from "next/link";
import { ExpertCard } from "@/components/expert-card";
import { categories, type CategorySlug } from "@/lib/experts";
import { filterExperts, type Sort } from "@/lib/filter";
import { loadCatalog } from "@/lib/supabase/catalog";

type Params = { q?: string; category?: string; sort?: string; maxPrice?: string };
export default async function Catalog({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const category = categories.some((item) => item.slug === params.category)
    ? (params.category as CategorySlug)
    : "";
  const sort: Sort = params.sort === "low" || params.sort === "high" ? params.sort : "default";
  const maxPrice = params.maxPrice ? Number(params.maxPrice) : undefined;
  const rows = filterExperts(
    {
      query: typeof params.q === "string" ? params.q : undefined,
      category,
      sort,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    },
    await loadCatalog(),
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
              defaultValue={params.q ?? ""}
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
            <label htmlFor="max-price">Giá tối đa</label>
            <select id="max-price" name="maxPrice" defaultValue={params.maxPrice ?? ""}>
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

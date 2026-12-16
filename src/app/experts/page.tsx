import Link from "next/link";
import { ExpertCard } from "@/components/expert-card";
import { categories, type CategorySlug } from "@/lib/experts";
import { type Sort } from "@/lib/filter";
import { filterCatalog } from "@/lib/catalog-filters";
import { eligibleMatches, scoreMatches, rankMatches } from "@/lib/matching";
import { loadCatalog, loadMatchingAvailability, loadOpenDurations } from "@/lib/supabase/catalog";
import { supabaseConfig } from "@/lib/supabase/config";
import { money } from "@/lib/experts";
import { vietnamDate, vietnamTime } from "@/lib/booking";
import { localSimilarities } from "@/lib/supabase/semantic-matching";

type Params = {
  q?: string;
  category?: string;
  sort?: string;
  maxPrice?: string;
  skill?: string;
  duration?: string;
  availability?: string;
  mode?: string;
};
export default async function Catalog({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const category: CategorySlug | "" = categories.some((item) => item.slug === params.category)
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
  const matching = params.mode === "match";
  const configured = Boolean(supabaseConfig());
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 300) : undefined;
  const filters = {
    query,
    category,
    sort,
    maxPrice: maxPrice && Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : undefined,
    duration,
    skill,
  };
  const [experts, availability, open] = await Promise.all([
    loadCatalog(),
    !matching && days ? loadOpenDurations(days) : undefined,
    matching && configured ? loadMatchingAvailability(days ?? 30) : undefined,
  ]);
  const eligible =
    open && query
      ? eligibleMatches(
          experts,
          filters,
          new Map([...open].map(([id, schedule]) => [id, new Set(schedule.keys())])),
        )
      : [];
  const scored = query ? scoreMatches(query, eligible) : [];
  const semantic = query && scored.length ? await localSimilarities(query, eligible) : null;
  const matches = rankMatches(scored, semantic ?? undefined, semantic ? 0.25 : 0, 0.8);
  const rows = matching
    ? matches.map(({ expert }) => expert)
    : filterCatalog(experts, filters, availability);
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
            {matching && <input type="hidden" name="mode" value="match" />}
            <label htmlFor="catalog-query">{matching ? "Nhu cầu tư vấn" : "Từ khóa"}</label>
            <input
              id="catalog-query"
              name="q"
              maxLength={300}
              defaultValue={query}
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
            <select
              id="catalog-availability"
              name="availability"
              defaultValue={days ?? (matching ? 30 : "")}
            >
              {!matching && <option value="">Mọi lịch</option>}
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
            {!matching && (
              <>
                <label htmlFor="sort">Sắp xếp</label>
                <select id="sort" name="sort" defaultValue={sort}>
                  <option value="default">Mặc định</option>
                  <option value="low">Giá thấp đến cao</option>
                  <option value="high">Giá cao đến thấp</option>
                </select>
              </>
            )}
            <div className="filter-actions">
              <button className="button" type="submit">
                Áp dụng
              </button>
              <Link href={matching ? "/experts?mode=match" : "/experts"} className="textlink">
                Xóa lọc
              </Link>
            </div>
          </form>
        </aside>
        <section aria-label="Kết quả tìm kiếm">
          {matching ? (
            <p className="notice" role="status">
              {semantic
                ? "Gợi ý kết hợp ngữ nghĩa và từ khóa (AI chạy cục bộ)"
                : "Gợi ý theo từ khóa (không dùng AI)"}{" "}
              · tối đa 5 hồ sơ có dịch vụ và lịch trống phù hợp. Vui lòng chọn ngân sách, thời lượng
              và lĩnh vực bằng bộ lọc. <Link href="/experts">Xem danh mục đầy đủ</Link>
            </p>
          ) : (
            <Link className="textlink" href="/experts?mode=match">
              Gợi ý theo nhu cầu ↗
            </Link>
          )}
          <div className="result-meta">
            <strong>{rows.length} hồ sơ minh họa</strong>
            <span>Giá và dịch vụ chỉ để xem trước</span>
          </div>
          {rows.length ? (
            <div className="expertgrid catalog-grid">
              {rows.map((expert, index) => (
                <ExpertCard
                  expert={expert}
                  key={expert.slug}
                  reason={
                    matching ? (
                      <div className="match-reason">
                        {matches[index].tags.length > 0 && (
                          <p>Kỹ năng trùng từ khóa: {matches[index].tags.join(", ")}</p>
                        )}
                        {matches[index].tags.length === 0 && (
                          <p>
                            {matches[index].lexical > 0
                              ? "Từ khóa xuất hiện trong nội dung hồ sơ."
                              : `Nội dung liên quan: ${expert.role} · ${expert.tags.join(", ")}`}
                          </p>
                        )}
                        {expert.services.map((service) => {
                          const next = open?.get(expert.id ?? "")?.get(service.duration_minutes);
                          return (
                            <p key={service.id}>
                              {service.title} · {service.duration_minutes} phút ·{" "}
                              {money(service.price_vnd)}
                              {next && (
                                <>
                                  <br />
                                  {vietnamDate(next)}, {vietnamTime(next)} (GMT+7)
                                </>
                              )}
                            </p>
                          );
                        })}
                      </div>
                    ) : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h2>Chưa có hồ sơ phù hợp</h2>
              <p>
                {matching && !configured
                  ? "Chưa kết nối lịch thực tế. Bạn vẫn có thể xem danh mục demo."
                  : matching && !query
                    ? "Nhập kỹ năng hoặc mục tiêu để bắt đầu."
                    : "Thử từ khóa cụ thể hơn hoặc nới ngân sách, thời lượng hay ngày trống."}
              </p>
              <Link
                href={query ? `/experts?q=${encodeURIComponent(query)}` : "/experts"}
                className="button outline"
              >
                Xem tất cả chuyên gia
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

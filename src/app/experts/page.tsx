import { localPath } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { ExpertCard } from "@/components/expert-card";
import { categories, type CategorySlug } from "@/lib/experts";
import { type Sort } from "@/lib/filter";
import { filterCatalog } from "@/lib/catalog-filters";
import { eligibleMatches, scoreLocalizedMatches, rankMatches } from "@/lib/matching";
import { loadCatalog, loadOpenDurations } from "@/lib/supabase/catalog";
import { supabaseConfig } from "@/lib/supabase/config";
import { localSimilarities } from "@/lib/supabase/semantic-matching";
import {
  hostedMatchingEnabled,
  matchingCatalog,
  matchingFixtureEnabled,
} from "@/lib/supabase/matching-catalog";
import { matchingInput, maxQueryLength } from "@/lib/matching-request";
import { MatchingResults } from "@/components/matching-results";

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
  const { language, t } = await getI18n();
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
  const configured = Boolean(supabaseConfig()) || matchingFixtureEnabled();
  const requestFields = {
    q: params.q,
    category: params.category,
    duration: params.duration,
    availability: params.availability,
    maxPrice: params.maxPrice,
    skill: params.skill,
  };
  const parsed = matchingInput(requestFields);
  const query = matching
    ? parsed.query
    : typeof params.q === "string"
      ? params.q.trim().slice(0, maxQueryLength)
      : undefined;
  const filters = {
    query,
    category,
    sort,
    maxPrice: maxPrice && Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : undefined,
    duration,
    skill,
  };
  const [catalog, availability] = await Promise.all([
    matching
      ? matchingCatalog(days ?? 30, category || undefined)
      : loadCatalog(category || undefined).then((experts) => ({
          experts,
          open: undefined,
          preview: false,
        })),
    !matching && days ? loadOpenDurations(days) : undefined,
  ]);
  const { experts, open, preview } = catalog;
  const eligible =
    open && query
      ? eligibleMatches(
          experts,
          parsed.filters,
          new Map([...open].map(([id, schedule]) => [id, new Set(schedule.keys())])),
          language,
        )
      : [];
  const scored = query ? scoreLocalizedMatches(query, eligible, language) : [];
  const semantic = query && scored.length ? await localSimilarities(query, eligible) : null;
  const matches = rankMatches(scored, semantic ?? undefined, semantic ? 0.25 : 0, 0.8);
  const rows = matching ? [] : filterCatalog(experts, filters, availability, language);
  const semanticRequest =
    matching && !semantic && query && configured && hostedMatchingEnabled()
      ? JSON.stringify({ ...requestFields, q: query, language })
      : undefined;
  return (
    <main className="wrap section catalog">
      <div className="eyebrow">{t("KHÁM PHÁ / HỒ SƠ DEMO")}</div>
      <h1>{t("Gặp người phù hợp với mục tiêu của bạn.")}</h1>
      <p className="intro">
        {matching
          ? t(
              "Mô tả mục tiêu và chọn bộ lọc. Gợi ý dựa trên hồ sơ chuyên gia hư cấu và dịch vụ phù hợp.",
            )
          : t(
              "Danh sách chuyên gia hư cấu để xem trước trải nghiệm ExpertHub. Tìm kiếm danh mục theo từ khóa.",
            )}
      </p>
      <div className="catalog-layout">
        <aside className="filter-panel">
          <h2>{t("Bộ lọc")}</h2>
          <form action={localPath("/experts", language)}>
            {matching && <input type="hidden" name="mode" value="match" />}
            <label htmlFor="catalog-query">{matching ? t("Nhu cầu tư vấn") : t("Từ khóa")}</label>
            <input
              id="catalog-query"
              name="q"
              maxLength={maxQueryLength}
              defaultValue={query}
              placeholder={t("Kỹ năng, lĩnh vực...")}
            />
            {matching && (
              <p className="matching-help">
                {t(
                  "Hãy mô tả mục tiêu tư vấn. Tránh nhập email, số điện thoại hoặc dữ liệu lịch hẹn.",
                )}
              </p>
            )}
            {matching && parsed.tooLong && (
              <p className="notice" role="alert">
                {t("Nội dung tối đa 300 ký tự.")}
              </p>
            )}
            <label htmlFor="catalog-category">{t("Lĩnh vực")}</label>
            <select id="catalog-category" name="category" defaultValue={category}>
              <option value="">{t("Tất cả lĩnh vực")}</option>
              {categories.map((item) => (
                <option value={item.slug} key={item.slug}>
                  {t(item.name)}
                </option>
              ))}
            </select>
            <label htmlFor="catalog-skill">{t("Kỹ năng")}</label>
            <input
              id="catalog-skill"
              name="skill"
              defaultValue={skill}
              placeholder={t("Ví dụ: Python")}
            />
            <label htmlFor="catalog-duration">{t("Thời lượng")}</label>
            <select id="catalog-duration" name="duration" defaultValue={duration ?? ""}>
              <option value="">{t("Mọi thời lượng")}</option>
              <option value="30">{t("30 phút")}</option>
              <option value="60">{t("60 phút")}</option>
            </select>
            <label htmlFor="catalog-availability">{t("Lịch trống")}</label>
            <select
              id="catalog-availability"
              name="availability"
              defaultValue={days ?? (matching ? 30 : "")}
            >
              {!matching && <option value="">{t("Mọi lịch")}</option>}
              <option value="7">{t("Trong 7 ngày tới")}</option>
              <option value="30">{t("Trong 30 ngày tới")}</option>
            </select>
            <label htmlFor="max-price">{t("Giá tối đa")}</label>
            <select
              id="max-price"
              name="maxPrice"
              defaultValue={typeof params.maxPrice === "string" ? params.maxPrice : ""}
            >
              <option value="">{t("Không giới hạn")}</option>
              <option value="350000">{t("350.000đ")}</option>
              <option value="450000">{t("450.000đ")}</option>
              <option value="550000">{t("550.000đ")}</option>
            </select>
            {!matching && (
              <>
                <label htmlFor="sort">{t("Sắp xếp")}</label>
                <select id="sort" name="sort" defaultValue={sort}>
                  <option value="default">{t("Mặc định")}</option>
                  <option value="low">{t("Giá thấp đến cao")}</option>
                  <option value="high">{t("Giá cao đến thấp")}</option>
                </select>
              </>
            )}
            <div className="filter-actions">
              <button className="button" type="submit">
                {t("Áp dụng")}
              </button>
              <Link href={matching ? "/experts?mode=match" : "/experts"} className="textlink">
                {t("Xóa lọc")}
              </Link>
            </div>
          </form>
        </aside>
        {matching ? (
          <MatchingResults
            key={JSON.stringify(requestFields)}
            local={Boolean(semantic)}
            request={semanticRequest}
            preview={preview}
            configured={configured}
            hasQuery={Boolean(query)}
            initial={matches.map(({ expert, tags }) => ({
              expert,
              tags,
              times: Object.fromEntries(open?.get(expert.id ?? expert.slug) ?? []),
            }))}
          />
        ) : (
          <section aria-label={t("Kết quả tìm kiếm")}>
            <Link className="textlink" href="/experts?mode=match">
              {t("Gợi ý theo nhu cầu ↗")}
            </Link>
            <div className="result-meta">
              <strong>
                {rows.length}
                {" " + t("hồ sơ minh họa")}
              </strong>
              <span>{t("Giá và dịch vụ chỉ để xem trước")}</span>
            </div>
            {rows.length ? (
              <div className="expertgrid catalog-grid">
                {rows.map((expert) => (
                  <ExpertCard expert={expert} key={expert.slug} />
                ))}
              </div>
            ) : (
              <div className="empty">
                <h2>{t("Chưa có hồ sơ phù hợp")}</h2>
                <p>{t("Thử từ khóa cụ thể hơn hoặc nới ngân sách, thời lượng hay ngày trống.")}</p>
                <Link href="/experts" className="button outline">
                  {t("Xem tất cả chuyên gia")}
                </Link>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

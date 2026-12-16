import { localizedProfile } from "@/lib/catalog-language";
import { getI18n } from "@/lib/i18n-server";
import Link from "@/components/locale";
import { categories, money } from "@/lib/experts";
import { loadFeaturedExperts } from "@/lib/supabase/catalog";
import { ExpertCard } from "@/components/expert-card";
import { SearchForm } from "@/components/search-form";
import { Benefits } from "@/components/benefits";
import { SiteIcon } from "@/components/site-icon";
import { ExpertPortrait } from "@/components/expert-portrait";
export default async function Home() {
  const { language, t } = await getI18n();
  const experts = await (
    await loadFeaturedExperts()
  ).map((expert) => localizedProfile(expert, language));
  const featured = ["minh-anh", "thanh-vy", "quang-nam"].flatMap((slug) => {
    const expert = experts.find((item) => item.slug === slug);
    return expert ? [expert] : [];
  });
  return (
    <main className="flagship-home">
      <div className="wrap hero" id="match">
        <div>
          <div className="eyebrow">
            <span className="dot" />
            {" " + t("KIẾN THỨC THỰC TẾ · KẾT NỐI 1:1")}
          </div>
          <h1>
            {t("Gặp đúng người.")}
            <br />
            <em>{t("Đi xa hơn.")}</em>
          </h1>
          <p className="intro">
            {t(
              "Từ câu hỏi đầu tiên đến bước ngoặt lớn trong sự nghiệp. Tìm người có kinh nghiệm phù hợp và xem trước một buổi trao đổi riêng, theo nhu cầu của bạn.",
            )}
          </p>
          <SearchForm />
          <Link className="button outline demo-entry" href="/demo">
            {t("Khám phá Demo Mode")} <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="heroart" aria-label={t("Minh họa hồ sơ chuyên gia hư cấu")}>
          <div className="arttop">
            <span>{t("Hồ sơ chuyên gia")}</span>
            <span>{t("BẢN DEMO")}</span>
          </div>
          <div className="floatcards">
            {featured.map((expert, index) => (
              <div className={`floatcard float-${index}`} key={expert.slug}>
                <div className="float-avatar">
                  <ExpertPortrait expert={expert} />
                </div>
                <div>
                  <div className="name">{expert.name}</div>
                  <div className="role">{expert.role}</div>
                  <div className="price">
                    {money(expert.price, language)}{" "}
                    <span>
                      / {expert.services[0]?.duration_minutes ?? 45}
                      {" " + t("phút")}
                    </span>
                  </div>
                </div>
                <span className="check">
                  {t(categories.find((item) => item.slug === expert.category)?.name ?? "")}
                </span>
              </div>
            ))}
          </div>
          <div className="artfoot">
            <span>
              <b>{t("Chuyên môn khác nhau.")}</b>
              <br />
              {t("Một nơi để tìm câu trả lời.")}
            </span>
            <span>{t("Tư vấn 1:1")}</span>
          </div>
        </div>
      </div>
      <Benefits />
      <section className="wrap section section-reveal" id="categories">
        <div className="head">
          <div>
            <h2>{t("Bạn muốn phát triển ở đâu?")}</h2>
            <p>{t("Chọn lĩnh vực phù hợp với mục tiêu của bạn.")}</p>
          </div>
          <Link className="textlink" href="/experts">
            {t("Tất cả chuyên gia →")}
          </Link>
        </div>
        <div className="categories">
          {categories.map((item) => (
            <Link className="category" href={`/experts?category=${item.slug}`} key={item.slug}>
              <span className="caticon" aria-hidden="true">
                <SiteIcon name={item.slug} size={20} />
              </span>
              <b>{t(item.name)}</b>
              <small>{t(item.description)}</small>
            </Link>
          ))}
        </div>
      </section>
      <section className="expertsection" id="experts">
        <div className="wrap section section-reveal">
          <div className="head">
            <div>
              <h2>{t("Những người bạn có thể gặp")}</h2>
              <p>{t("Khám phá hồ sơ chuyên gia hư cấu và dịch vụ minh họa.")}</p>
            </div>
            <Link href="/experts" className="textlink">
              {t("Xem tất cả →")}
            </Link>
          </div>
          <div className="expertgrid">
            {experts.slice(0, 6).map((expert) => (
              <ExpertCard expert={expert} key={expert.slug} />
            ))}
          </div>
        </div>
      </section>
      <section id="how" className="wrap section how section-reveal">
        <h2>
          {t("Một cuộc trò chuyện có thể")}
          <br />
          {t("thay đổi hướng đi của bạn.")}
        </h2>
        <div className="steps">
          <article className="step">
            <div className="n">01.</div>
            <h3>{t("Chia sẻ mục tiêu")}</h3>
            <p>{t("Mô tả vấn đề của bạn hoặc khám phá chuyên gia theo lĩnh vực.")}</p>
          </article>
          <article className="step">
            <div className="n">02.</div>
            <h3>{t("Chọn người phù hợp")}</h3>
            <p>{t("Xem hồ sơ, chuyên môn và mức giá minh họa.")}</p>
          </article>
          <article className="step">
            <div className="n">03.</div>
            <h3>{t("Xem trước buổi trao đổi")}</h3>
            <p>{t("Chọn dịch vụ và khung giờ GMT+7 rồi xác nhận đặt lịch mô phỏng.")}</p>
          </article>
        </div>
      </section>
      <div className="wrap">
        <div className="cta">
          <div>
            <h2>{t("Bước tiếp theo bắt đầu từ một câu hỏi.")}</h2>
            <p>
              {t("Không cần biết chính xác mình cần ai. Hãy bắt đầu với điều bạn muốn giải quyết.")}
            </p>
          </div>
          <Link className="button" href="/#match">
            {t("Tìm chuyên gia ngay ↗")}
          </Link>
        </div>
      </div>
    </main>
  );
}

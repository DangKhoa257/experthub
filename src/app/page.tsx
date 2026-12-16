import Link from "next/link";
import { categories, money } from "@/lib/experts";
import { loadFeaturedExperts } from "@/lib/supabase/catalog";
import { ExpertCard } from "@/components/expert-card";
import { SearchForm } from "@/components/search-form";
import { Benefits } from "@/components/benefits";
import { SiteIcon } from "@/components/site-icon";
import { ExpertPortrait } from "@/components/expert-portrait";
export default async function Home() {
  const experts = await loadFeaturedExperts();
  const featured = ["minh-anh", "thanh-vy", "quang-nam"].flatMap((slug) => {
    const expert = experts.find((item) => item.slug === slug);
    return expert ? [expert] : [];
  });
  return (
    <main>
      <div className="wrap hero" id="match">
        <div>
          <div className="eyebrow">
            <span className="dot" /> KIẾN THỨC THỰC TẾ · KẾT NỐI 1:1
          </div>
          <h1>
            Gặp đúng người.
            <br />
            <em>Đi xa hơn.</em>
          </h1>
          <p className="intro">
            Từ câu hỏi đầu tiên đến bước ngoặt lớn trong sự nghiệp. Tìm người có kinh nghiệm phù hợp
            và xem trước một buổi trao đổi riêng, theo nhu cầu của bạn.
          </p>
          <SearchForm />
        </div>
        <div className="heroart" aria-label="Minh họa hồ sơ chuyên gia hư cấu">
          <div className="artgrid" />
          <div className="orb" />
          <div className="arttop">
            <span>THE RIGHT PEOPLE.</span>
            <span>01 / DISCOVER</span>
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
                    {money(expert.price)}{" "}
                    <span>/ {expert.services[0]?.duration_minutes ?? 45} phút</span>
                  </div>
                </div>
                <span className="check">
                  {categories.find((item) => item.slug === expert.category)?.name}
                </span>
              </div>
            ))}
          </div>
          <div className="artfoot">
            <span>
              <b>Chuyên môn khác nhau.</b>
              <br />
              Một nơi để tìm câu trả lời.
            </span>
            <span>✳ &nbsp; 1:1 Sessions</span>
          </div>
        </div>
      </div>
      <Benefits />
      <section className="wrap section" id="categories">
        <div className="head">
          <div>
            <div className="eyebrow">01 / KHÁM PHÁ</div>
            <h2>Bạn muốn phát triển ở đâu?</h2>
            <p>Chọn lĩnh vực phù hợp với mục tiêu của bạn.</p>
          </div>
          <Link className="textlink" href="/experts">
            Tất cả chuyên gia →
          </Link>
        </div>
        <div className="categories">
          {categories.map((item) => (
            <Link className="category" href={`/experts?category=${item.slug}`} key={item.slug}>
              <span className="caticon" aria-hidden="true">
                <SiteIcon name={item.slug} size={20} />
              </span>
              <b>{item.name}</b>
              <small>{item.description}</small>
            </Link>
          ))}
        </div>
      </section>
      <section className="expertsection" id="experts">
        <div className="wrap section">
          <div className="head">
            <div>
              <div className="eyebrow">02 / KẾT NỐI</div>
              <h2>Những người bạn có thể gặp</h2>
              <p>Khám phá hồ sơ chuyên gia hư cấu và dịch vụ minh họa.</p>
            </div>
            <Link href="/experts" className="textlink">
              Xem tất cả →
            </Link>
          </div>
          <div className="expertgrid">
            {experts.slice(0, 6).map((expert) => (
              <ExpertCard expert={expert} key={expert.slug} />
            ))}
          </div>
        </div>
      </section>
      <section id="how" className="wrap section how">
        <div className="eyebrow center">03 / BẮT ĐẦU</div>
        <h2>
          Một cuộc trò chuyện có thể
          <br />
          thay đổi hướng đi của bạn.
        </h2>
        <div className="steps">
          <article className="step">
            <div className="n">01.</div>
            <h3>Chia sẻ mục tiêu</h3>
            <p>Mô tả vấn đề của bạn hoặc khám phá chuyên gia theo lĩnh vực.</p>
          </article>
          <article className="step">
            <div className="n">02.</div>
            <h3>Chọn người phù hợp</h3>
            <p>Xem hồ sơ, chuyên môn và mức giá minh họa.</p>
          </article>
          <article className="step">
            <div className="n">03.</div>
            <h3>Xem trước buổi trao đổi</h3>
            <p>Chọn dịch vụ và khung giờ GMT+7 rồi xác nhận đặt lịch mô phỏng.</p>
          </article>
        </div>
      </section>
      <div className="wrap">
        <div className="cta">
          <div>
            <h2>Bước tiếp theo bắt đầu từ một câu hỏi.</h2>
            <p>Không cần biết chính xác mình cần ai. Hãy bắt đầu với điều bạn muốn giải quyết.</p>
          </div>
          <Link className="button" href="/#match">
            Tìm chuyên gia ngay ↗
          </Link>
        </div>
      </div>
    </main>
  );
}

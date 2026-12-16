"use client";
import { useI18n } from "@/components/locale";

import Link from "@/components/locale";
import { useEffect, useState, useSyncExternalStore } from "react";
import { vietnamDate, vietnamTime } from "@/lib/booking";
import { money } from "@/lib/experts";
import { localizedProfile } from "@/lib/catalog-language";
import { profileCount } from "@/lib/i18n";
import type { CatalogExpert } from "@/lib/supabase/catalog";
import { ExpertCard } from "./expert-card";

export type MatchCard = { expert: CatalogExpert; tags: string[]; times: Record<string, string> };
type Result = { source: "semantic" | "empty" | "keyword" | "keyword-empty"; cards: MatchCard[] };
const unchanged = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function MatchingResults({
  initial,
  local,
  request,
  preview,
  configured,
  hasQuery,
}: {
  initial: MatchCard[];
  local: boolean;
  request?: string;
  preview: boolean;
  configured: boolean;
  hasQuery: boolean;
}) {
  const { language, t } = useI18n();
  const [result, setResult] = useState<Result | null>(null);
  const hydrated = useSyncExternalStore(unchanged, clientSnapshot, serverSnapshot);
  useEffect(() => {
    if (!request) return;
    const cancel = new AbortController();
    const timeout = setTimeout(() => cancel.abort("deadline"), 8500);
    async function load() {
      try {
        const response = await fetch("/api/matching", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: request,
          signal: cancel.signal,
        });
        if (!response.ok) throw new Error("Semantic matching unavailable");
        const answer: Result = await response.json();
        if (!cancel.signal.aborted) {
          setResult(
            answer.source === "semantic" && !answer.cards.length && initial.length
              ? { source: "keyword-empty", cards: initial }
              : answer,
          );
        }
      } catch {
        if (cancel.signal.reason !== "unmount") setResult({ source: "keyword", cards: initial });
      } finally {
        clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      clearTimeout(timeout);
      cancel.abort("unmount");
    };
  }, [request, initial]);

  const pending = Boolean(request && hydrated && !result);
  const cards = result?.cards ?? initial;
  const label =
    result?.source === "semantic"
      ? t("Gợi ý ngữ nghĩa bằng AI")
      : result?.source === "empty"
        ? t("Không có dịch vụ và lịch trống đáp ứng bộ lọc")
        : local
          ? t("Gợi ý kết hợp ngữ nghĩa và từ khóa (AI chạy cục bộ)")
          : t("Gợi ý theo từ khóa (không dùng AI)");
  return (
    <section aria-label={t("Kết quả tìm kiếm")} aria-busy={pending}>
      <p className="notice" role="status">
        <strong>{pending ? t("Đang phân tích nhu cầu…") : label}</strong>
        {" · "}
        {pending
          ? t("Đang hiển thị kết quả từ khóa trong lúc chờ.")
          : t("Tối đa 5 hồ sơ phù hợp với dịch vụ và khung giờ đã chọn.")}
        {result?.source === "keyword" && t(" Phân tích ngữ nghĩa hiện chưa khả dụng.")}
        {result?.source === "keyword-empty" && t(" Chưa tìm thấy gợi ý ngữ nghĩa phù hợp.")}
      </p>
      {preview && (
        <p className="notice">
          {t(
            "Preview dùng hồ sơ và khung giờ hư cấu để thử thuật toán. Lịch ở đây không thể đặt trực tiếp.",
          )}
        </p>
      )}
      <div className="result-meta">
        <strong>{profileCount(cards.length, language)}</strong>
        <span>{t("Giá và dịch vụ chỉ để xem trước")}</span>
      </div>
      {cards.length ? (
        <div className="expertgrid catalog-grid">
          {cards.map(({ expert, tags, times }, index) => (
            <ExpertCard
              key={expert.slug}
              expert={expert}
              reason={
                <div className="match-reason">
                  <p>
                    <strong>
                      {t("Gợi ý") + " "}
                      {index + 1}
                    </strong>{" "}
                    ·{" "}
                    {tags.length
                      ? tags.map((tag) => t(tag)).join(", ")
                      : localizedProfile(expert, language).role}
                  </p>
                  {expert.services.map((service) => {
                    const next = times[service.duration_minutes];
                    return (
                      <p key={service.id}>
                        {t(service.title)} · {service.duration_minutes}
                        {` ${t("phút ·")} ${money(service.price_vnd, language)}`}
                        {next && (
                          <>
                            <br />
                            {vietnamDate(next, language)}, {vietnamTime(next)} (GMT+7)
                          </>
                        )}
                      </p>
                    );
                  })}
                </div>
              }
            />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h2>{pending ? t("Đang tìm hồ sơ phù hợp") : t("Chưa có hồ sơ phù hợp")}</h2>
          <p>
            {!hasQuery
              ? t("Nhập kỹ năng hoặc mục tiêu để bắt đầu.")
              : !configured
                ? t("Chưa kết nối lịch thực tế. Bạn vẫn có thể xem danh mục demo.")
                : t(
                    "Thử mô tả mục tiêu cụ thể hơn hoặc xem lại các bộ lọc ngân sách, thời lượng và lịch trống.",
                  )}
          </p>
          <Link href="/experts" className="button outline">
            {t("Xem tất cả chuyên gia")}
          </Link>
        </div>
      )}
    </section>
  );
}

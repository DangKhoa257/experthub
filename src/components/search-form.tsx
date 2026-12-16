"use client";
import { localPath } from "@/lib/i18n";
import { useI18n } from "@/components/locale";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
export function SearchForm() {
  const { language, t } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim())
      startTransition(() =>
        router.push(
          localPath(`/experts?mode=match&q=${encodeURIComponent(query.trim())}`, language),
        ),
      );
  }
  return (
    <>
      <form
        className="searchbox"
        action={localPath("/experts", language)}
        onSubmit={submit}
        aria-busy={pending}
      >
        <input type="hidden" name="mode" value="match" />
        <label className="searchlabel" htmlFor="query">
          {t("Bạn đang cần được tư vấn về điều gì?")}
        </label>
        <textarea
          id="query"
          name="q"
          maxLength={300}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("Ví dụ: Tôi muốn chuyển ngành sang Data Analyst...")}
          required
        />
        <div className="searchbottom">
          <span role="status">
            {pending ? t("Đang tìm hồ sơ…") : t("Gợi ý theo nhu cầu, dịch vụ và lịch trống")}
          </span>
          <button type="submit" className="button" disabled={pending}>
            {t("Tìm chuyên gia ↗")}
          </button>
        </div>
      </form>
      <div className="examples">
        {t("Thử ngay:")}{" "}
        {[
          [t("Chuyển ngành Data Analyst"), t("Tôi muốn chuyển ngành sang Data Analyst")],
          [t("Tự động hóa với AI"), t("Tôi muốn tự động hóa báo cáo hằng tuần bằng AI")],
          [t("Xây dựng thương hiệu"), t("Tôi cần định vị thương hiệu cho sản phẩm mới")],
        ].map(([label, value]) => (
          <button className="chip" type="button" onClick={() => setQuery(value)} key={value}>
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

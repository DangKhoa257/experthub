"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
export function SearchForm() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim())
      startTransition(() =>
        router.push(`/experts?mode=match&q=${encodeURIComponent(query.trim())}`),
      );
  }
  return (
    <>
      <form className="searchbox" action="/experts" onSubmit={submit} aria-busy={pending}>
        <input type="hidden" name="mode" value="match" />
        <label className="searchlabel" htmlFor="query">
          ✳ &nbsp; Bạn đang cần được tư vấn về điều gì?
        </label>
        <textarea
          id="query"
          name="q"
          maxLength={300}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ví dụ: Tôi muốn chuyển ngành sang Data Analyst..."
          required
        />
        <div className="searchbottom">
          <span role="status">
            {pending ? "Đang tìm hồ sơ…" : "Gợi ý theo từ khóa · không dùng AI"}
          </span>
          <button type="submit" className="button" disabled={pending}>
            Tìm chuyên gia ↗
          </button>
        </div>
      </form>
      <div className="examples">
        Thử ngay:{" "}
        {[
          ["Chuyển ngành Data Analyst", "Tôi muốn chuyển ngành sang Data Analyst"],
          ["Ứng dụng AI", "AI"],
          ["Xây dựng thương hiệu", "Thương hiệu"],
        ].map(([label, value]) => (
          <button className="chip" type="button" onClick={() => setQuery(value)} key={value}>
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

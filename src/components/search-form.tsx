"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
export function SearchForm() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim()) router.push(`/experts?q=${encodeURIComponent(query.trim())}`);
  }
  return (
    <>
      <form className="searchbox" onSubmit={submit}>
        <label className="searchlabel" htmlFor="query">
          ✳ &nbsp; Bạn đang cần được tư vấn về điều gì?
        </label>
        <textarea
          id="query"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ví dụ: Tôi muốn chuyển ngành sang Data Analyst..."
          required
        />
        <div className="searchbottom">
          <span>Tìm theo từ khóa trong bản demo</span>
          <button type="submit" className="button">
            Tìm chuyên gia ↗
          </button>
        </div>
      </form>
      <div className="examples">
        Thử ngay:{" "}
        {[
          ["Chuyển ngành Data Analyst", "Data Analyst"],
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

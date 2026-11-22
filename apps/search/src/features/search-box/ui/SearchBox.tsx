import { hudButton } from "@r0/ui";
import { type FormEvent, useId, useState } from "react";
import { useNavigate } from "react-router";

import * as s from "./search-box.css.ts";

export interface SearchBoxProps {
  initial?: string;
  /** 큰 첫 화면용 */
  size?: "lg" | "md";
}

/** 검색어 칸. 제목·저자·출판사·ISBN, 초성(ㅊㅅㅈㅇㅈ)으로 찾는다. */
export function SearchBox({ initial = "", size = "md" }: SearchBoxProps) {
  const [q, setQ] = useState(initial);
  const navigate = useNavigate();
  const id = useId();

  function submit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    void navigate(`/search${params.size ? `?${params}` : ""}`);
  }

  return (
    <form role="search" className={s.form[size]} onSubmit={submit}>
      <label htmlFor={id} className={s.label}>
        장서 검색
      </label>
      <div className={s.row}>
        <input
          id={id}
          className={s.input}
          type="search"
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="제목, 저자, 출판사, ISBN 또는 초성"
          aria-describedby={`${id}-hint`}
          autoComplete="off"
        />
        <button type="submit" className={hudButton({ size: size === "lg" ? "lg" : "md" })}>
          검색
        </button>
      </div>
      <p id={`${id}-hint`} className={s.hint}>
        예) 소년이 온다 · 한강 · 9788936433598 · ㅊㅅㅈㅇㅈ
      </p>
    </form>
  );
}

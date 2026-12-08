// [파일 설명] 검색어 칸. 제출하면 /search?q=… 주소로 옮겨 가고, 검색 조건은 주소창에 남습니다(주소만 공유해도 같은 결과).
// hudButton: 버튼 모양 클래스를 만드는 함수(vanilla-extract recipes). <button>에도 링크에도 붙일 수 있습니다.
import { hudButton } from "@r0/ui";
// useId: 컴포넌트마다 겹치지 않는 id를 만들어 줍니다. label과 input을 잇는 데 씁니다(같은 칸이 한 화면에 둘 있어도 안전).
import { type FormEvent, useId, useState } from "react";
import { useNavigate } from "react-router";

import * as s from "./search-box.css.ts";

export interface SearchBoxProps {
  // 처음 칸에 들어 있을 검색어(검색 결과 화면에서는 지금 검색어)
  initial?: string;
  // lg는 첫 화면의 큰 검색칸, md는 검색 결과 위의 보통 크기
  size?: "lg" | "md";
}

// 기본값이 있는 선택 props는 구조 분해에서 = 로 기본값을 줍니다.
export function SearchBox({ initial = "", size = "md" }: SearchBoxProps) {
  // 입력칸 글자를 React 상태로 들고 있는 "제어 컴포넌트"입니다.
  const [q, setQ] = useState(initial);
  const navigate = useNavigate();
  const id = useId();

  // 폼을 제출(Enter 또는 검색 버튼)할 때 부릅니다.
  function submit(e: FormEvent) {
    // 브라우저 기본 동작(페이지 새로 읽기)을 막고 앱 안에서 주소만 바꿉니다.
    e.preventDefault();
    // URLSearchParams: 주소의 ?뒤 부분을 안전하게 만들어 줍니다(한글·특수 문자를 알아서 인코딩).
    const params = new URLSearchParams();
    // 앞뒤 빈칸만 있는 검색어는 넣지 않습니다.
    if (q.trim()) params.set("q", q.trim());
    // 검색어가 없으면 조건 없이 /search로 갑니다. params.size는 들어 있는 값의 개수입니다.
    void navigate(`/search${params.size ? `?${params}` : ""}`);
  }

  return (
    // role="search": 화면 낭독기의 "랜드마크" 목록에 검색 영역으로 나타나 바로 건너갈 수 있습니다.
    <form role="search" className={s.form[size]} onSubmit={submit}>
      {/* placeholder만으로는 레이블을 대신할 수 없어 보이는 레이블을 따로 둡니다(htmlFor로 input과 연결). */}
      <label htmlFor={id} className={s.label}>
        장서 검색
      </label>
      <div className={s.row}>
        <input
          id={id}
          className={s.input}
          type="search"
          // name="q"를 주면 브라우저 자동 완성·폼 데이터에서도 이 칸을 알아봅니다.
          name="q"
          // value와 onChange를 함께 줘야 React가 칸의 글자를 관리합니다.
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="제목, 저자, 출판사, ISBN 또는 초성"
          // 아래 예시 문장을 칸의 설명으로 이어, 칸에 들어가면 화면 낭독기가 함께 읽습니다.
          aria-describedby={`${id}-hint`}
          // 검색칸이 이전 입력을 제안하지 않게 끕니다(공용 PC 배려).
          autoComplete="off"
        />
        <button type="submit" className={hudButton({ size: size === "lg" ? "lg" : "md" })}>
          검색
        </button>
      </div>
      {/* 위 input의 aria-describedby가 가리키는 설명 문장 */}
      <p id={`${id}-hint`} className={s.hint}>
        예) 소년이 온다 · 한강 · 9788936433598 · ㅊㅅㅈㅇㅈ
      </p>
    </form>
  );
}

// [파일 설명] 검색 결과 목록의 한 줄(표지·분류·제목·저자·대출 가능 여부). 마우스나 키보드 초점이 닿으면 상세 정보를 미리 받아 둡니다.
import type { BookSummary } from "@r0/domain";
// kdcClass: 분류 번호(800)로 분류 이름(문학)을, kindLabels: 자료 유형(도서·음반)에 맞는 용어를 돌려줍니다.
import { kdcClass, kindLabels } from "@r0/domain";
// useQueryClient: 데이터 캐시 자체를 꺼내는 훅. 여기서는 미리 받기(prefetch)에 씁니다.
import { useQueryClient } from "@tanstack/react-query";
// Link: 페이지를 새로 읽지 않고 주소만 바꿔 화면을 옮기는 react-router의 링크(<a href>로 그려져 새 탭 열기도 됨).
import { Link } from "react-router";

import { keys, useApi } from "@/shared/api";

import { Availability } from "./Availability.tsx";
// vanilla-extract 스타일 파일. 빌드할 때 CSS 파일로 바뀌고, 여기에는 클래스 이름만 남습니다.
import * as s from "./book.css.ts";
import { Cover } from "./Cover.tsx";

// 컴포넌트의 props를 구조 분해로 바로 꺼냅니다({ book }).
export function BookRow({ book }: { book: BookSummary }) {
  const api = useApi();
  const client = useQueryClient();
  // 미리 받기 함수. 이미 캐시에 신선한 값이 있으면 다시 받지 않으므로 여러 번 불러도 괜찮습니다.
  const prefetch = () =>
    // void는 "돌려받은 Promise를 일부러 기다리지 않는다"는 표시입니다(린트가 놓친 Promise로 보지 않게).
    void client.prefetchQuery({ queryKey: keys.book(book.id), queryFn: () => api.book(book.id) });
  return (
    // onPointerEnter(마우스·펜·터치가 올라옴)와 onFocus(Tab으로 링크에 초점이 옴) 때 미리 받아, 누르는 순간 상세가 바로 열리고 표지 전환도 이어집니다.
    <article className={`${s.row} ${s.card}`} onPointerEnter={prefetch} onFocus={prefetch}>
      {/* 옆에 제목이 있으므로 표지는 장식(decorative)으로 숨깁니다. */}
      <Cover book={book} decorative />
      <div>
        <span className={s.kdcTag}>
          {book.kind === "music" ? `${kindLabels("music").item} · ` : ""}
          {book.kdc} {kdcClass(book.kdc).name} · {book.category}
        </span>
        {/* 목록 안 제목은 h3: 페이지 제목(h1) → 결과 머리(h2) → 책 제목(h3) 순으로 화면 낭독기의 제목 탐색 순서가 맞습니다. */}
        <h3 className={s.title}>
          {/* 이 링크는 CSS로 줄 전체를 덮어(가상 요소) 어디를 눌러도 상세로 갑니다. 링크는 하나라 Tab도 한 번만 멈춥니다. */}
          <Link className={s.titleLink} to={`/books/${book.id}`}>
            {book.title}
          </Link>
        </h3>
        <p className={s.meta}>
          <span className={s.metaAuthor}>{book.author}</span>
          <span>{book.publisher}</span>
          <span>{book.pubYear}년</span>
        </p>
      </div>
      <div className={s.side}>
        {/* 대출 가능 여부를 색과 글자로 함께 보여 주는 배지(색만으로 구분하지 않기, WCAG 1.4.1). */}
        <Availability
          total={book.totalCopies}
          available={book.availableCopies}
          waiting={book.waitingReservations}
        />
      </div>
    </article>
  );
}

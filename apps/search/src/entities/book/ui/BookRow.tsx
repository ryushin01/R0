import type { BookSummary } from "@r0/domain";
import { kdcClass, kindLabels } from "@r0/domain";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";

import { keys, useApi } from "@/shared/api";

import { Availability } from "./Availability.tsx";
import * as s from "./book.css.ts";
import { Cover } from "./Cover.tsx";

/**
 * 검색 결과 한 줄. 제목 링크가 줄 전체를 덮어 어디를 눌러도 상세로 간다.
 * 포인터가 올라가거나 초점이 오면 상세 정보를 미리 받아 두어, 누르면 바로 열리고 표지가 이어진다.
 */
export function BookRow({ book }: { book: BookSummary }) {
  const api = useApi();
  const client = useQueryClient();
  const prefetch = () =>
    void client.prefetchQuery({ queryKey: keys.book(book.id), queryFn: () => api.book(book.id) });
  return (
    <article className={`${s.row} ${s.card}`} onPointerEnter={prefetch} onFocus={prefetch}>
      <Cover book={book} decorative />
      <div>
        <span className={s.kdcTag}>
          {book.kind === "music" ? `${kindLabels("music").item} · ` : ""}
          {book.kdc} {kdcClass(book.kdc).name} · {book.category}
        </span>
        <h3 className={s.title}>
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
        <Availability
          total={book.totalCopies}
          available={book.availableCopies}
          waiting={book.waitingReservations}
        />
      </div>
    </article>
  );
}

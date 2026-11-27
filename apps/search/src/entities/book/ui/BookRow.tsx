import type { BookSummary } from "@r0/domain";
import { kdcClass, kindLabels } from "@r0/domain";
import { BookCover } from "@r0/ui";
import { Link } from "react-router";

import { Availability } from "./Availability.tsx";
import * as s from "./book.css.ts";

/** 검색 결과 한 줄. 제목 링크가 줄 전체를 덮어 어디를 눌러도 상세로 간다. */
export function BookRow({ book }: { book: BookSummary }) {
  return (
    <article className={`${s.row} ${s.card}`}>
      <BookCover
        title={book.title}
        author={book.author}
        kdc={book.kdc}
        category={book.category}
        seed={book.isbn13}
        kind={book.kind}
        coverUrl={book.coverUrl}
        decorative
      />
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

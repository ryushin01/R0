import type { BookSummary } from "@r0/domain";
import { BookCover } from "@r0/ui";
import { ViewTransition } from "react";

export interface CoverProps {
  book: Pick<
    BookSummary,
    "id" | "title" | "author" | "kdc" | "category" | "isbn13" | "kind" | "coverUrl"
  > & { coverCredit?: string | null };
  /** 표지 출처의 상품 페이지(상세 화면) */
  coverHref?: string | null;
  /** 옆에 제목이 이미 있으면 true(표지를 장식으로 숨김) */
  decorative?: boolean;
}

/**
 * 책 표지. 같은 책의 표지끼리 같은 이름을 붙여, 검색 결과에서 상세로(또는 되돌아) 옮겨 갈 때
 * 작은 표지가 큰 표지로 이어지며 커지게 한다(View Transitions, 지원하지 않는 브라우저는 그냥 바뀜).
 */
export function Cover({ book, coverHref, decorative = false }: CoverProps) {
  return (
    <ViewTransition name={`cover-${book.id}`}>
      <BookCover
        title={book.title}
        author={book.author}
        kdc={book.kdc}
        category={book.category}
        seed={book.isbn13}
        kind={book.kind}
        coverUrl={book.coverUrl}
        coverCredit={book.coverCredit}
        coverHref={coverHref}
        decorative={decorative}
      />
    </ViewTransition>
  );
}

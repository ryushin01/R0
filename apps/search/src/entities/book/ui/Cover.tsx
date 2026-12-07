// [파일 설명] 책 표지 + 화면 전환 이름표. 검색 결과·상세·관련 도서가 이 컴포넌트로 표지를 그립니다.
// import type은 타입만 가져와 빌드 결과(자바스크립트)에 남지 않습니다.
import type { BookSummary } from "@r0/domain";
import { BookCover } from "@r0/ui";
// ViewTransition: React 19.3의 컴포넌트. 브라우저의 View Transitions API(바뀌기 전·후 화면을 찍어 부드럽게 잇는 기능)를 React가 대신 다룹니다.
import { ViewTransition } from "react";

// 표지에 필요한 책 정보만 받습니다. Pick<타입, 키>는 큰 타입에서 필요한 칸만 골라낸 타입을 만듭니다.
export interface CoverProps {
  book: Pick<
    BookSummary,
    "id" | "title" | "author" | "kdc" | "category" | "isbn13" | "kind" | "coverUrl"
    // & 는 두 타입을 합칩니다. 상세 화면만 표지 출처(coverCredit)를 넘기므로 선택(?)으로 둡니다.
  > & { coverCredit?: string | null };
  // 표지 출처의 상품 페이지 주소(YES24). 있으면 출처 글자를 링크로 겁니다.
  coverHref?: string | null;
  // 목록처럼 옆에 제목이 이미 있으면 표지를 화면 낭독기에서 숨겨 같은 말을 두 번 읽지 않게 합니다.
  decorative?: boolean;
}

// 구조 분해할 때 decorative = false처럼 기본값을 줄 수 있습니다.
export function Cover({ book, coverHref, decorative = false }: CoverProps) {
  return (
    // 같은 책의 표지에 같은 name을 붙입니다. 화면 이동(Transition)으로 이 이름이 사라지는 쪽과 나타나는 쪽에 모두 있으면 React가 "공유 요소 전환"으로 표지를 이어 움직입니다.
    <ViewTransition name={`cover-${book.id}`}>
      <BookCover
        // 아래는 공통 표지 컴포넌트(@r0/ui)에 책 정보를 하나씩 넘깁니다.
        title={book.title}
        author={book.author}
        kdc={book.kdc}
        category={book.category}
        // 표지 무늬를 책마다 다르게 정하는 씨앗값(ISBN). 같은 책은 늘 같은 무늬가 나옵니다.
        seed={book.isbn13}
        kind={book.kind}
        // 표지 그림 주소. 없거나 받지 못하면 그림 없이 그리는 "생성 표지"로 대신합니다(오프라인에서도 구별됨).
        coverUrl={book.coverUrl}
        coverCredit={book.coverCredit}
        coverHref={coverHref}
        decorative={decorative}
      />
    </ViewTransition>
  );
}

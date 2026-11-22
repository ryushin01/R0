import { useEffect } from "react";

/** 페이지마다 고유한 제목(WCAG 2.4.2) */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · R0 도서관 검색` : "R0 도서관 검색";
  }, [title]);
}

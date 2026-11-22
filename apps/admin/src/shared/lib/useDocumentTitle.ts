import { useEffect } from "react";

/** 페이지마다 고유한 제목(WCAG 2.4.2) */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · R0 사서 콘솔` : "R0 사서 콘솔";
  }, [title]);
}

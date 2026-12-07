import { useEffect } from "react";

/** 페이지마다 고유한 제목(WCAG 2.4.2). 제목이 비면 사이트 이름만 쓴다. */
export function useDocumentTitle(title: string, site: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${site}` : site;
  }, [title, site]);
}

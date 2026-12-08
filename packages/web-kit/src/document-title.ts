// [파일 설명] 브라우저 탭 제목을 바꾸는 훅
import { useEffect } from "react";

/** 페이지마다 고유한 제목(WCAG 2.4.2). 제목이 비면 사이트 이름만 쓴다. */
export function useDocumentTitle(title: string, site: string) {
  // 제목은 React 바깥(document)의 값이라 그린 뒤 effect에서 바꿉니다.
  useEffect(() => {
    document.title = title ? `${title} · ${site}` : site;
  }, [title, site]);
}

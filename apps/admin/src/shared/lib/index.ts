// [파일 설명] 어드민 공용 도우미(shared/lib)의 공개 창구. 날짜 형식 등은 검색 웹과 같은 것을 @r0/web-kit에서 다시 내보냅니다.
// 공통 훅을 다른 이름(useTitle)으로 가져와, 아래에서 어드민 제목 꼬리를 붙인 같은 이름의 훅을 만듭니다.
import { useDocumentTitle as useTitle } from "@r0/web-kit";

export { useStreamedText } from "./useStreamedText.ts";
export { dueLabel, formatDate, formatShortDate, pad } from "@r0/web-kit";

// 페이지마다 고유한 탭 제목: "제목 · R0 사서 콘솔"(접근성: 페이지마다 다른 <title>)
export function useDocumentTitle(title: string) {
  useTitle(title, "R0 사서 콘솔");
}

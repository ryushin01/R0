// [파일 설명] shared/lib 공개 창구. 날짜 형식은 두 앱이 함께 쓰는 @r0/web-kit에서 그대로 내보내고, 페이지 제목만 검색 웹 이름을 붙여 감쌉니다.
// 같은 이름을 이 파일에서 다시 만들기 위해 가져올 때 이름을 useTitle로 바꿉니다(as).
import { useDocumentTitle as useTitle } from "@r0/web-kit";

// 가져와서 바로 다시 내보내기(re-export). 화면 코드는 "@/shared/lib"만 알면 됩니다.
export { dueLabel, formatDate, formatShortDate, pad } from "@r0/web-kit";

// 훅(use로 시작하는 함수)은 다른 훅을 부를 수 있습니다. 여기서는 사이트 이름만 정해 넘깁니다.
export function useDocumentTitle(title: string) {
  useTitle(title, "R0 도서관 검색");
}

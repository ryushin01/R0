// [파일 설명] 검색 웹의 시작점. 브라우저가 index.html을 읽은 뒤 가장 먼저 실행하는 파일입니다.
// 검색 웹 전용 글꼴(Signika·카카오 작은글씨·Pretendard)을 불러옵니다. CSS만 들어 있어 값을 받지 않고 import만 합니다.
import "@r0/ui/fonts/search";

// StrictMode: 개발 중에만 effect를 두 번 돌려 보며 정리(cleanup)를 빠뜨린 코드를 찾아 줍니다. 운영 빌드에는 영향이 없습니다.
import { StrictMode } from "react";
// createRoot: React 18부터의 화면 그리기 시작 함수입니다(동시성 기능 Transition·Suspense를 쓰려면 이것으로 시작해야 함).
import { createRoot } from "react-dom/client";

// "@/"는 src 폴더를 가리키는 별칭(tsconfig·vite 설정)입니다. FSD 구조의 가장 위 계층인 app에서 App을 가져옵니다.
import { App } from "@/app";

// index.html의 <div id="root">를 찾습니다. 없을 수도 있다고 타입이 알려 주므로(null 가능) 아래에서 확인합니다.
const root = document.getElementById("root");
if (root) {
  // 이 요소 안에 React가 화면 전체를 그리고 관리합니다.
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

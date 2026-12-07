// [파일 설명] 사서 콘솔(어드민 웹)의 시작점. 브라우저가 index.html을 읽은 뒤 가장 먼저 실행합니다.
// 어드민 전용 글꼴(Overpass·Stylish·Pretendard). CSS만 들어 있어 import만 합니다.
import "@r0/ui/fonts/admin";

// StrictMode: 개발 중에만 effect를 두 번 돌려 정리(cleanup)를 빠뜨린 곳을 찾아 줍니다.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "@/app";

// index.html의 <div id="root">. 없을 수도 있어(null) 아래에서 확인합니다.
const root = document.getElementById("root");
if (root) {
  // 이 요소 안에 React가 화면 전체를 그립니다.
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

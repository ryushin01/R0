// [파일 설명] antd Card 제목을 제목 요소(h2)로 바꿔 주는 작은 컴포넌트
// import type: 타입만 가져오므로 빌드 결과에서 지워집니다.
import type { ReactNode } from "react";

// antd Card의 제목은 기본이 div라 스크린리더의 "제목으로 이동"에 잡히지 않습니다. h2로 감싸되 글자 모양은 Card 기본을 그대로 따릅니다(inherit).
export function CardTitle({ children }: { children: ReactNode }) {
  return (
    <h2 style={{ margin: 0, fontSize: "inherit", fontWeight: "inherit", lineHeight: "inherit" }}>
      {children}
    </h2>
  );
}

// [파일 설명] 없는 주소로 왔을 때의 화면("SIGNAL LOST")과 첫 화면으로 가는 링크
import { crtTitle, hudButton } from "@r0/ui";
import { Link } from "react-router";

import { useDocumentTitle } from "@/shared/lib";

export function NotFoundPage() {
  // 없는 화면도 고유한 탭 제목을 줍니다(WCAG 2.4.2).
  useDocumentTitle("찾을 수 없는 화면");
  return (
    <div
      // 이 화면에서만 쓰는 작은 배치라 따로 스타일 파일을 두지 않고 style 속성으로 줍니다.
      style={{
        padding: "96px 16px",
        textAlign: "center",
        display: "grid",
        gap: "24px",
        justifyItems: "center",
      }}
    >
      {/* crtTitle(번짐 효과) 위에 넓은 자간만 더합니다. */}
      <h1 className={crtTitle} style={{ letterSpacing: "0.42em", fontWeight: 400, margin: 0 }}>
        SIGNAL LOST
      </h1>
      <p style={{ margin: 0 }}>찾는 화면이 없습니다. 주소를 다시 확인해 주세요.</p>
      {/* 버튼 모양이지만 다른 화면으로 가므로 링크입니다(hudButton 클래스로 모양만 빌림). */}
      <Link className={hudButton()} to="/">
        처음으로
      </Link>
    </div>
  );
}

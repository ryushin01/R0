import { crtTitle, hudButton } from "@r0/ui";
import { Link } from "react-router";

import { useDocumentTitle } from "@/shared/lib";

export function NotFoundPage() {
  useDocumentTitle("찾을 수 없는 화면");
  return (
    <div
      style={{
        padding: "96px 16px",
        textAlign: "center",
        display: "grid",
        gap: "24px",
        justifyItems: "center",
      }}
    >
      <h1 className={crtTitle} style={{ letterSpacing: "0.42em", fontWeight: 400, margin: 0 }}>
        SIGNAL LOST
      </h1>
      <p style={{ margin: 0 }}>찾는 화면이 없습니다. 주소를 다시 확인해 주세요.</p>
      <Link className={hudButton()} to="/">
        처음으로
      </Link>
    </div>
  );
}

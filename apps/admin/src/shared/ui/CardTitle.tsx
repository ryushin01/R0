import type { ReactNode } from "react";

/** antd Card 제목을 제목 요소(h2)로 — 화면 낭독기의 제목 탐색에 잡히게 한다. */
export function CardTitle({ children }: { children: ReactNode }) {
  return (
    <h2 style={{ margin: 0, fontSize: "inherit", fontWeight: "inherit", lineHeight: "inherit" }}>
      {children}
    </h2>
  );
}

import type { ReactNode } from "react";

import * as s from "./log.css.ts";

export interface LogPanelProps {
  /** 작은 머리글(예: SHELF 08/10). 장식이라 화면 낭독기에서는 숨긴다. */
  label: string;
  /** 화면 낭독기와 문서 구조를 위한 제목 */
  heading: ReactNode;
  /** 제목을 눈에도 보이게 할지 */
  showHeading?: boolean;
  headingLevel?: 2 | 3;
  children: ReactNode;
  id?: string;
  className?: string;
}

/** '로그' 패널: 네모 점 머리글, 빗금 막대, 빛 번진 본문 */
export function LogPanel({
  label,
  heading,
  showHeading = false,
  headingLevel = 2,
  children,
  id,
  className,
}: LogPanelProps) {
  // 제목 단계(h2·h3)를 골라 페이지의 제목 구조에 맞춥니다. 변수에 태그 이름을 담아 JSX에서 컴포넌트처럼 씁니다.
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <section
      className={[s.log, className].filter(Boolean).join(" ")}
      // 제목을 이 구역의 이름으로 연결해 스크린리더가 "○○, 구역"으로 읽게 합니다.
      aria-labelledby={id ? `${id}-title` : undefined}
      id={id}
    >
      <span className={s.rail} aria-hidden="true" />
      <div className={s.header} aria-hidden="true">
        {label}
      </div>
      <Heading
        id={id ? `${id}-title` : undefined}
        // 제목을 숨겨도 스크린리더에는 남깁니다(화면 밖 숨김).
        className={showHeading ? s.title : s.hiddenTitle}
      >
        {heading}
      </Heading>
      <div className={s.body}>{children}</div>
    </section>
  );
}

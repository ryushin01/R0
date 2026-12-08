// [파일 설명] 화면 머리: 작은 HUD 머리글 + 제목(h1) + 설명 + 오른쪽 동작 버튼
import type { ReactNode } from "react";

import * as s from "./page-header.css.ts";

export function PageHeader({
  label,
  title,
  description,
  extra,
  // 받는 값: 머리글(영문 꾸밈 글자), 제목, 설명(선택), 오른쪽 동작(선택). ?가 붙은 속성은 넘기지 않아도 됩니다.
}: {
  label: string;
  title: string;
  description?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <header className={s.head}>
      <div>
        {/* 꾸밈용 영문 머리글은 제목과 뜻이 겹쳐 스크린리더에서 숨깁니다. */}
        <p className={s.label} aria-hidden="true">
          {label}
        </p>
        {/* 화면마다 h1은 하나(제목 구조의 시작) */}
        <h1 className={s.title}>{title}</h1>
        {description ? <p className={s.description}>{description}</p> : null}
      </div>
      {extra ? <div className={s.extra}>{extra}</div> : null}
    </header>
  );
}

import type { ReactNode } from "react";

import * as s from "./page-header.css.ts";

/** 화면 머리: 작은 HUD 머리글 + 제목(h1) + 설명 + 오른쪽 동작 */
export function PageHeader({
  label,
  title,
  description,
  extra,
}: {
  label: string;
  title: string;
  description?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <header className={s.head}>
      <div>
        <p className={s.label} aria-hidden="true">
          {label}
        </p>
        <h1 className={s.title}>{title}</h1>
        {description ? <p className={s.description}>{description}</p> : null}
      </div>
      {extra ? <div className={s.extra}>{extra}</div> : null}
    </header>
  );
}

import type { ReactNode } from "react";

import * as s from "./misc.css.ts";

/** 화면 맨 위 안내 띠(데모 모드·오프라인 대체). 내용이 바뀌면 화면 낭독기가 읽는다. */
export function StatusBanner({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    // role="status": 내용이 바뀌면 스크린리더가 하던 말을 마친 뒤 읽습니다.
    <div className={s.banner} role="status">
      <span className={s.bannerDot} aria-hidden="true" />
      <span>{children}</span>
      {action}
    </div>
  );
}

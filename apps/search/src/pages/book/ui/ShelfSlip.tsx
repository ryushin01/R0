// [파일 설명] 청구기호 쪽지 인쇄: 서가에 있는 책의 제목·저자·청구기호·위치만 담은 작은 쪽지를 인쇄합니다(도서관 안 검색 PC에서 적어 가지 않아도 되게).
// 화면에는 버튼만 보이고, 쪽지는 인쇄할 때만 보입니다(인쇄용 CSS는 slip.css.ts).
import { HudButton } from "@r0/ui";

import * as s from "./slip.css.ts";

export interface ShelfSlipProps {
  book: { title: string; author: string };
  // 서가에 있는 복본 한 권의 청구기호와 위치
  copy: { callNumber: string; location: string };
}

export function ShelfSlip({ book, copy }: ShelfSlipProps) {
  function print() {
    const root = document.documentElement;
    // html에 표시를 붙인 동안에만 "쪽지 말고는 숨김" 인쇄 규칙이 걸립니다. 평소의 페이지 인쇄(Ctrl+P)는 그대로입니다.
    root.dataset.print = "slip";
    // afterprint: 인쇄 창이 닫히면(인쇄·취소 모두) 한 번 불립니다. once라 리스너가 쌓이지 않습니다.
    window.addEventListener("afterprint", () => delete root.dataset.print, { once: true });
    window.print();
  }

  return (
    <div>
      <HudButton size="sm" tone="quiet" onClick={print}>
        청구기호 쪽지 인쇄
      </HudButton>
      {/* 화면에서는 숨기고(display: none) 인쇄할 때만 보입니다. role="group"과 이름으로 무엇인지 알립니다. */}
      <div className={s.slip} role="group" aria-label="청구기호 쪽지">
        <p className={s.slipLabel}>R0 도서관 · 청구기호</p>
        <p className={s.slipCall}>{copy.callNumber}</p>
        <p className={s.slipLocation}>{copy.location}</p>
        <p className={s.slipTitle}>{book.title}</p>
        <p className={s.slipAuthor}>{book.author}</p>
      </div>
    </div>
  );
}

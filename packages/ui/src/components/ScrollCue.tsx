import * as s from "./misc.css.ts";

export interface ScrollCueProps {
  onClick: () => void;
  label?: string;
}

/** 아래쪽 가운데의 마우스 모양 '다음 장면' 버튼 */
export function ScrollCue({ onClick, label = "다음 장면으로(스크롤해도 됩니다)" }: ScrollCueProps) {
  return (
    <button type="button" className={s.scrollCue} onClick={onClick} aria-label={label}>
      {/* 마우스 모양 그림은 꾸밈이라 숨기고, 버튼 이름은 aria-label이 맡습니다. */}
      <svg width="22" height="42" viewBox="0 0 22 42" aria-hidden="true">
        <rect
          x="1"
          y="1"
          width="20"
          height="30"
          rx="10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <line
          // 마우스 휠 선(아래로 움직이는 애니메이션, misc.css.ts)
          className={s.wheel}
          x1="11"
          y1="8"
          x2="11"
          y2="13"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path d="M6 35l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    </button>
  );
}

// [파일 설명] CRT 화면 느낌의 글자 효과(번짐·잔상)와 화면 밖 숨김 스타일
import { style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

/** 큰 제목: 빨강·파랑이 살짝 어긋난 CRT 번짐(SVG 필터) */
export const crtTitle = style({
  // CrtFilters.tsx에 정의한 SVG 필터를 가져다 씁니다.
  filter: "url(#r0-crt-title)",
  textShadow: vars.shadow.soft,
});

/** 본문 로그 글자: 위아래 잔상 + 빛 번짐 */
export const logText = style({
  textShadow: vars.shadow.log,
});

// display: none과 달리 스크린리더는 읽을 수 있도록 1px 상자 안에 잘라 숨깁니다.
/** 화면에는 숨기고 화면 낭독기에는 읽히는 글 */
export const visuallyHidden = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  margin: "-1px",
  padding: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
});

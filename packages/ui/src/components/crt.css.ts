import { style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

/** 큰 제목: 빨강·파랑이 살짝 어긋난 CRT 번짐(SVG 필터) */
export const crtTitle = style({
  filter: "url(#r0-crt-title)",
  textShadow: vars.shadow.soft,
});

/** 본문 로그 글자: 위아래 잔상 + 빛 번짐 */
export const logText = style({
  textShadow: vars.shadow.log,
});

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

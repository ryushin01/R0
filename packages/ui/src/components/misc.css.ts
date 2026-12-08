// [파일 설명] 작은 공통 요소의 스타일: 스크롤 안내 버튼, 본문 바로가기, 안내 띠
import { keyframes, style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

// 마우스 휠 선이 아래로 내려가며 사라지는 움직임
const roll = keyframes({
  "0%": { transform: "translateY(0)", opacity: 1 },
  "70%": { transform: "translateY(6px)", opacity: 0 },
  "100%": { transform: "translateY(0)", opacity: 0 },
});

export const scrollCue = style({
  display: "grid",
  placeItems: "center",
  width: vars.size.tap,
  height: "52px",
  padding: 0,
  border: 0,
  background: "none",
  color: "#e9e6e2",
  cursor: "pointer",
  opacity: 0.9,
});

export const wheel = style({ animation: `${roll} 1.8s ease-in-out infinite` });

export const skipLink = style({
  position: "fixed",
  top: "8px",
  left: "8px",
  zIndex: 100,
  padding: "12px 18px",
  background: vars.color.bgRaised,
  border: `1px solid ${vars.color.lineStrong}`,
  color: vars.color.textBright,
  // 평소에는 화면 위로 올려 숨기고, 키보드 초점을 받으면 제자리로 내려옵니다.
  transform: "translateY(-200%)",
  selectors: { "&:focus": { transform: "none" } },
});

export const banner = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "center",
  gap: "6px 14px",
  padding: "8px 16px",
  borderBottom: `1px solid ${vars.color.line}`,
  background: "rgba(240, 180, 154, 0.10)",
  color: vars.color.textBright,
  fontSize: "13px",
  letterSpacing: "0.04em",
  textAlign: "center",
});

export const bannerDot = style({
  width: "8px",
  height: "8px",
  background: vars.color.accent,
  boxShadow: `0 0 8px ${vars.color.accent}`,
});

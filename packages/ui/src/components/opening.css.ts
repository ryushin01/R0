// [파일 설명] 오프닝 화면(Opening)의 스타일: 가운데 제목과 천천히 깜빡이는 준비 문구
import { keyframes, style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";
import { PULSE_MIN_OPACITY, STATUS_ALPHA, STATUS_RGB } from "./opening-pulse.ts";

const pulse = keyframes({ "0%, 100%": { opacity: PULSE_MIN_OPACITY }, "50%": { opacity: 1 } });

export const opening = style({
  position: "relative",
  zIndex: 1,
  minHeight: "100svh",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "3em",
  textAlign: "center",
  padding: "16px",
});

export const title = style({
  margin: 0,
  fontFamily: vars.font.display,
  fontWeight: 400,
  fontSize: "clamp(22px, 3.85vw, 48px)",
  letterSpacing: "0.42em",
  // 자간만큼 들여 써서 가운데 정렬이 오른쪽으로 치우치지 않게 합니다.
  textIndent: "0.42em",
  textTransform: "uppercase",
  color: vars.color.text,
});

export const status = style({
  margin: 0,
  fontSize: "11px",
  letterSpacing: "0.4em",
  textIndent: "0.4em",
  textTransform: "uppercase",
  color: `rgba(${STATUS_RGB.join(",")},${String(STATUS_ALPHA)})`,
  // 준비 중임을 알리는 느린 깜빡임("동작 줄이기"면 전역 규칙이 멈춤)
  animation: `${pulse} 1.8s ease-in-out infinite`,
});

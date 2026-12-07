// [파일 설명] 표지(BookCover)의 스타일: 생성 표지(분류 색 바탕·무늬·글자)와 그림 표지
import { createVar, style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

// 책마다 다른 바탕 색상각. BookCover가 assignInlineVars로 값을 넣습니다.
export const hue = createVar();

export const cover = style({
  vars: { [hue]: "195" },
  position: "relative",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  // 책 표지 비율 2:3
  aspectRatio: "2 / 3",
  width: "100%",
  padding: "10% 9%",
  overflow: "hidden",
  border: `1px solid ${vars.color.line}`,
  // 같은 색상각에서 밝기만 다른 두 색으로 대각선 그라데이션을 만듭니다.
  background: `linear-gradient(160deg, hsl(${hue} 45% 16%), hsl(${hue} 50% 6%) 70%), ${vars.color.bgRaised}`,
  color: vars.color.textBright,
  boxShadow: "inset 0 0 24px rgba(0,0,0,0.6)",
  // 컨테이너 쿼리 기준: 안의 글자 크기를 화면이 아니라 표지 너비(cqi)에 맞춰, 작은 썸네일에서도 글자가 비율대로 줄어듭니다.
  containerType: "inline-size",
  selectors: {
    // 아래쪽을 어둡게 눌러 제목·저자 글자가 무늬 위에서도 잘 읽히게 한다(대비 4.5:1 이상).
    "&::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      background: "linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,0.72) 78%)",
      pointerEvents: "none",
    },
    // 왼쪽 가는 세로선(책등 느낌)
    "&::before": {
      content: '""',
      position: "absolute",
      left: "6%",
      top: 0,
      bottom: 0,
      width: "1px",
      background: "rgba(198,245,255,0.25)",
    },
  },
});

/** 생성 표지의 무늬(책마다 다름). 글자 뒤에 옅게 깐다. */
export const pattern = style({
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  opacity: 0.32,
  pointerEvents: "none",
});

// 무늬(절대 위치) 위에 글자를 올리는 공통 값
const above = { position: "relative", zIndex: 1 } as const;

export const kdc = style({
  ...above,
  fontFamily: vars.font.body,
  fontSize: "clamp(8px, 7cqi, 12px)",
  letterSpacing: "0.3em",
  opacity: 0.8,
});

export const icon = style({
  ...above,
  width: "clamp(20px, 26cqi, 44px)",
  height: "clamp(20px, 26cqi, 44px)",
  alignSelf: "center",
  color: vars.color.textBright,
  opacity: 0.55,
});

export const title = style({
  ...above,
  margin: 0,
  fontFamily: vars.font.body,
  fontWeight: 700,
  fontSize: "clamp(11px, 12cqi, 22px)",
  lineHeight: 1.25,
  display: "-webkit-box",
  // 제목은 네 줄까지만 보이고 넘치면 말줄임표(…)
  WebkitLineClamp: 4,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
  textShadow: vars.shadow.soft,
});

export const author = style({
  ...above,
  fontSize: "clamp(9px, 8cqi, 14px)",
  color: vars.color.text,
  opacity: 0.9,
});

export const image = style({
  display: "block",
  width: "100%",
  aspectRatio: "2 / 3",
  objectFit: "cover",
  // 교보문고처럼 책이 떠 있는 느낌: 얇은 테두리와 아래로 번지는 그림자
  border: "1px solid rgba(255, 255, 255, 0.14)",
  borderRadius: "2px",
  background: vars.color.bgRaised,
  boxShadow: "0 10px 24px rgba(0, 0, 0, 0.55), 0 2px 6px rgba(0, 0, 0, 0.4)",
});

export const figure = style({ margin: 0 });

export const credit = style({ fontSize: "11px", color: vars.color.textDim, marginTop: "8px" });

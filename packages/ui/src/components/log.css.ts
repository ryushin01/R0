// [파일 설명] 로그 패널(LogPanel)의 스타일: 네모 점 머리글, 왼쪽 빗금 막대, 빛 번진 본문
import { style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

export const log = style({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  paddingLeft: "2.2em",
  color: vars.color.text,
  // 좁은 화면에서는 왼쪽 막대 자리를 없애고 막대를 제목 아래 가로로 둡니다.
  "@media": { "(max-width: 640px)": { paddingLeft: 0 } },
});

export const header = style({
  display: "flex",
  alignItems: "center",
  gap: "1em",
  margin: "0 0 1em",
  fontFamily: vars.font.body,
  fontSize: "11px",
  lineHeight: 1,
  letterSpacing: "0.32em",
  textTransform: "uppercase",
  whiteSpace: "nowrap",
  opacity: 0.9,
  selectors: {
    "&::before": {
      content: '""',
      flex: "0 0 auto",
      width: "0.7em",
      height: "0.7em",
      background: "currentColor",
      boxShadow: "0 0 6px currentColor",
    },
  },
});

// 45도 줄무늬를 7px 타일로 되풀이한 빗금(글자색을 따라감)
const hatch =
  "linear-gradient(45deg, currentColor 0, currentColor 30%, transparent 30%, transparent 50%, currentColor 50%, currentColor 80%, transparent 80%) 0 0 / 7px 7px";

/** 왼쪽의 빗금 막대(좁은 화면에서는 제목 아래 가로 막대) */
export const rail = style({
  position: "absolute",
  top: "12%",
  bottom: "12%",
  left: "0.75em",
  width: "7px",
  background: hatch,
  // 위아래 끝은 옅게, 가운데는 진하게 보이도록 투명도 마스크를 씌웁니다.
  maskImage: "linear-gradient(rgba(0,0,0,.06), rgba(0,0,0,.6), rgba(0,0,0,.06))",
  "@media": {
    "(max-width: 640px)": {
      position: "static",
      // order로 순서를 바꿔 좁은 화면에서는 막대가 제목과 본문 사이에 옵니다.
      order: 1,
      width: "auto",
      height: "7px",
      margin: "-0.1em 0 1em",
      maskImage: "linear-gradient(to right, rgba(0,0,0,.06), rgba(0,0,0,.6), rgba(0,0,0,.06))",
    },
  },
});

export const body = style({
  order: 2,
  fontSize: "clamp(17px, 1.6vw, 22px)",
  lineHeight: 1.55,
  letterSpacing: "0.02em",
  textShadow: vars.shadow.log,
});

export const title = style({
  order: 2,
  margin: "0 0 0.4em",
  fontFamily: vars.font.body,
  fontWeight: 700,
  fontSize: "clamp(24px, 2.6vw, 36px)",
  letterSpacing: "0.02em",
  color: vars.color.textBright,
  textShadow: vars.shadow.log,
});

export const hiddenTitle = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
});

// [파일 설명] 창 나누기 손잡이(ResizeHandle)의 스타일
import { style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

/** 창 나누기 손잡이: 맞힘 영역 24px, 가운데 1px 선이 마우스·초점에 빛난다 */
export const handle = style({
  position: "relative",
  width: "24px",
  minHeight: "24px",
  flex: "none",
  cursor: "col-resize",
  // 터치로 끌 때 화면이 스크롤되지 않게 합니다.
  touchAction: "none",
  userSelect: "none",
  background: "transparent",
  // 기본 외곽선은 지우고 아래 :focus-visible에서 안쪽 외곽선과 강조 선으로 초점을 보입니다.
  outline: "none",
  selectors: {
    "&::before": {
      content: '""',
      position: "absolute",
      insetBlock: 0,
      left: "50%",
      width: "1px",
      transform: "translateX(-50%)",
      background: vars.color.line,
      transition: "background-color .2s, box-shadow .2s, width .2s",
    },
    // 가운데 손잡이 눈금(세로 빗금 세 줄)
    "&::after": {
      content: '""',
      position: "absolute",
      top: "50%",
      left: "50%",
      width: "7px",
      height: "28px",
      transform: "translate(-50%, -50%)",
      backgroundImage: `repeating-linear-gradient(90deg, ${vars.color.lineStrong} 0 1px, transparent 1px 3px)`,
      opacity: 0.7,
      transition: "opacity .2s",
    },
    "&:hover::before, &:active::before": {
      width: "2px",
      background: vars.color.lineStrong,
      boxShadow: vars.shadow.soft,
    },
    "&:hover::after, &:focus-visible::after": { opacity: 1 },
    "&:focus-visible": {
      outline: `1px solid ${vars.color.accent}`,
      // 손잡이가 화면 가장자리에 붙어 있어 외곽선을 안쪽(-3px)에 그립니다.
      outlineOffset: "-3px",
    },
    "&:focus-visible::before": { width: "2px", background: vars.color.accent },
  },
  "@media": {
    "(prefers-reduced-motion: reduce)": {
      selectors: { "&::before, &::after": { transition: "none" } },
    },
  },
});

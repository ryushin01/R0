import { style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

export const log = style({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  paddingLeft: "2.2em",
  color: vars.color.text,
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
  maskImage: "linear-gradient(rgba(0,0,0,.06), rgba(0,0,0,.6), rgba(0,0,0,.06))",
  "@media": {
    "(max-width: 640px)": {
      position: "static",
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

import { createVar, style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

export const hue = createVar();

export const cover = style({
  vars: { [hue]: "195" },
  position: "relative",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  aspectRatio: "2 / 3",
  width: "100%",
  padding: "10% 9%",
  overflow: "hidden",
  border: `1px solid ${vars.color.line}`,
  background: `linear-gradient(160deg, hsl(${hue} 45% 16%), hsl(${hue} 50% 6%) 70%), ${vars.color.bgRaised}`,
  color: vars.color.textBright,
  boxShadow: "inset 0 0 24px rgba(0,0,0,0.6)",
  containerType: "inline-size",
  selectors: {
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

export const kdc = style({
  fontFamily: vars.font.body,
  fontSize: "clamp(8px, 7cqi, 12px)",
  letterSpacing: "0.3em",
  opacity: 0.8,
});

export const title = style({
  margin: 0,
  fontFamily: vars.font.body,
  fontWeight: 700,
  fontSize: "clamp(11px, 12cqi, 22px)",
  lineHeight: 1.25,
  display: "-webkit-box",
  WebkitLineClamp: 4,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
  textShadow: vars.shadow.soft,
});

export const author = style({
  fontSize: "clamp(9px, 8cqi, 14px)",
  color: vars.color.text,
  opacity: 0.9,
});

export const image = style({
  display: "block",
  width: "100%",
  aspectRatio: "2 / 3",
  objectFit: "cover",
  border: `1px solid ${vars.color.line}`,
  background: vars.color.bgRaised,
});

export const figure = style({ margin: 0 });

export const credit = style({ fontSize: "11px", color: vars.color.textDim, marginTop: "4px" });

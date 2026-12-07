import { keyframes, style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

const pulse = keyframes({ "0%, 100%": { opacity: 0.35 }, "50%": { opacity: 1 } });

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
  color: "rgba(198,245,255,0.75)",
  animation: `${pulse} 1.8s ease-in-out infinite`,
});

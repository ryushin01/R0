import { keyframes, style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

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

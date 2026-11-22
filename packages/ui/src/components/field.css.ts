import { style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

export const field = style({ display: "flex", flexDirection: "column", gap: "6px" });

export const label = style({
  fontSize: "12px",
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: vars.color.text,
});

export const input = style({
  minHeight: vars.size.tap,
  width: "100%",
  padding: "10px 14px",
  border: `1px solid ${vars.color.line}`,
  background: "rgba(5, 8, 11, 0.7)",
  color: vars.color.textBright,
  fontSize: "16px",
  letterSpacing: "0.02em",
  borderRadius: 0,
  transition: "border-color .2s, box-shadow .2s",
  selectors: {
    "&::placeholder": { color: "rgba(198, 245, 255, 0.55)" },
    "&:hover": { borderColor: vars.color.lineStrong },
    "&:focus-visible": {
      outline: `1px solid ${vars.color.accent}`,
      outlineOffset: "2px",
      borderColor: vars.color.text,
      boxShadow: "0 0 0 3px rgba(46,160,210,0.25)",
    },
    "&[aria-invalid='true']": { borderColor: vars.color.danger },
  },
});

export const hint = style({ fontSize: "13px", color: vars.color.textDim });
export const error = style({ fontSize: "13px", color: vars.color.danger });

export const check = style({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  minHeight: vars.size.tap,
  cursor: "pointer",
  fontSize: "15px",
});

export const checkbox = style({
  appearance: "none",
  flex: "0 0 auto",
  width: "20px",
  height: "20px",
  margin: 0,
  border: `1px solid ${vars.color.lineStrong}`,
  background: "transparent",
  display: "grid",
  placeItems: "center",
  cursor: "pointer",
  selectors: {
    "&:checked": { background: vars.color.text, boxShadow: `0 0 8px ${vars.color.glow}` },
    "&:checked::after": {
      content: '""',
      width: "10px",
      height: "6px",
      borderLeft: `2px solid ${vars.color.bg}`,
      borderBottom: `2px solid ${vars.color.bg}`,
      transform: "translateY(-1px) rotate(-45deg)",
    },
  },
});

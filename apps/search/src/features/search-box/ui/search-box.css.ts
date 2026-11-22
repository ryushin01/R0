import { vars } from "@r0/ui/theme";
import { style, styleVariants } from "@vanilla-extract/css";

const base = style({ display: "flex", flexDirection: "column", gap: "10px", width: "100%" });

export const form = styleVariants({
  lg: [base, { maxWidth: "720px", margin: "0 auto" }],
  md: [base],
});

export const label = style({
  fontSize: "11px",
  letterSpacing: "0.4em",
  textTransform: "uppercase",
  color: "rgba(198, 245, 255, 0.8)",
});

export const row = style({ display: "flex", gap: "12px", flexWrap: "wrap" });

export const input = style({
  flex: "1 1 240px",
  minHeight: "52px",
  padding: "12px 18px",
  border: `1px solid ${vars.color.line}`,
  background: "rgba(5, 8, 11, 0.72)",
  boxShadow: vars.shadow.insetGlow,
  color: vars.color.textBright,
  fontSize: "18px",
  letterSpacing: "0.04em",
  borderRadius: 0,
  selectors: {
    "&::placeholder": { color: "rgba(198, 245, 255, 0.55)" },
    "&:focus-visible": {
      outline: `1px solid ${vars.color.accent}`,
      outlineOffset: "2px",
      borderColor: vars.color.text,
    },
  },
});

export const hint = style({
  margin: 0,
  fontSize: "13px",
  color: vars.color.textDim,
  letterSpacing: "0.04em",
});

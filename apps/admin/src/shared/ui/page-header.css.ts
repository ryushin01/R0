import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const head = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  alignItems: "flex-end",
  gap: "16px",
  marginBottom: "28px",
});
export const label = style({
  margin: 0,
  display: "flex",
  alignItems: "center",
  gap: "10px",
  fontSize: "11px",
  letterSpacing: "0.32em",
  textTransform: "uppercase",
  color: vars.color.text,
  selectors: {
    "&::before": {
      content: '""',
      width: "0.7em",
      height: "0.7em",
      background: "currentColor",
      boxShadow: "0 0 6px currentColor",
    },
  },
});
export const title = style({
  margin: "10px 0 0",
  fontSize: "clamp(24px, 2.6vw, 32px)",
  fontWeight: 700,
  color: vars.color.textBright,
  textShadow: vars.shadow.log,
});
export const description = style({
  margin: "8px 0 0",
  color: vars.color.textDim,
  maxWidth: "720px",
});
export const extra = style({ display: "flex", gap: "8px", flexWrap: "wrap" });

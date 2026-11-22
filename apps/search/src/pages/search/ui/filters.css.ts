import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const panel = style({ display: "flex", flexDirection: "column", gap: "28px" });

export const fieldset = style({ margin: 0, padding: 0, border: 0, minWidth: 0 });

export const legend = style({
  padding: 0,
  marginBottom: "10px",
  fontSize: "11px",
  letterSpacing: "0.32em",
  textTransform: "uppercase",
  display: "flex",
  alignItems: "center",
  gap: "10px",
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

export const checks = style({ display: "grid", gridTemplateColumns: "1fr", gap: 0 });

export const count = style({ color: vars.color.textDim, fontSize: "13px" });

export const years = style({
  display: "flex",
  alignItems: "flex-end",
  gap: "10px",
  flexWrap: "wrap",
});

export const yearLabel = style({
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  fontSize: "13px",
  color: vars.color.textDim,
});

export const yearInput = style({
  width: "88px",
  minHeight: vars.size.tap,
  padding: "8px 10px",
  border: `1px solid ${vars.color.line}`,
  background: "rgba(5,8,11,0.7)",
  color: vars.color.textBright,
  fontSize: "16px",
  borderRadius: 0,
  selectors: { "&[aria-invalid='true']": { borderColor: vars.color.danger } },
});

export const error = style({ margin: "8px 0 0", color: vars.color.danger, fontSize: "13px" });

export const decades = style({ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "12px" });

export const decade = style({
  minHeight: "32px",
  padding: "4px 10px",
  border: `1px solid ${vars.color.line}`,
  background: "transparent",
  color: vars.color.text,
  fontSize: "13px",
  cursor: "pointer",
  selectors: {
    "&[aria-pressed='true']": {
      background: vars.color.panelStrong,
      borderColor: vars.color.text,
      color: vars.color.textBright,
    },
    "&:hover": { borderColor: vars.color.lineStrong },
  },
});

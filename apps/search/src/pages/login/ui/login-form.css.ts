import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const wrap = style({
  display: "grid",
  gap: "32px",
  width: "min(420px, 100%)",
  textAlign: "left",
});
export const form = style({ display: "grid", gap: "20px" });
export const formError = style({
  margin: 0,
  padding: "12px 14px",
  border: `1px solid ${vars.color.danger}`,
  color: vars.color.danger,
});
export const demo = style({
  display: "grid",
  gap: "12px",
  paddingTop: "24px",
  borderTop: `1px solid ${vars.color.line}`,
});
export const demoText = style({ margin: 0, color: vars.color.textDim, fontSize: "14px" });

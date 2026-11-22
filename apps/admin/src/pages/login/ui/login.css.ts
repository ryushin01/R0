import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const shell = style({
  position: "relative",
  zIndex: 1,
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
});
export const page = style({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "20px",
  padding: "48px 16px",
  textAlign: "center",
});
export const title = style({
  margin: 0,
  fontFamily: vars.font.display,
  fontWeight: 400,
  fontSize: "clamp(20px, 3.2vw, 40px)",
  letterSpacing: "0.42em",
  textIndent: "0.42em",
  textTransform: "uppercase",
  color: vars.color.text,
});
export const lead = style({ margin: 0, maxWidth: "460px", color: vars.color.textDim });
export const card = style({
  display: "grid",
  gap: "28px",
  width: "min(420px, 100%)",
  marginTop: "12px",
  textAlign: "left",
});
export const form = style({ display: "grid", gap: "18px" });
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
export const credit = style({ margin: "24px 0 0", fontSize: "12px", color: vars.color.textDim });

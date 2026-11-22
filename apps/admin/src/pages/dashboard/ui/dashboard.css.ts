import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const row = style({ marginTop: "16px" });
export const figure = style({ margin: 0 });
export const bars = style({
  display: "flex",
  alignItems: "flex-end",
  gap: "6px",
  height: "200px",
  paddingTop: "20px",
});
export const barCol = style({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "flex-end",
  height: "100%",
  gap: "4px",
  minWidth: 0,
});
export const bar = style({
  width: "100%",
  minHeight: "2px",
  background: `linear-gradient(to top, rgba(46,160,210,0.35), ${vars.color.text})`,
  boxShadow: `0 0 10px rgba(46,160,210,0.45)`,
});
export const barValue = style({ fontSize: "12px", color: vars.color.textDim });
export const barLabel = style({
  fontSize: "11px",
  color: vars.color.textDim,
  whiteSpace: "nowrap",
  overflow: "hidden",
});
export const caption = style({ marginTop: "8px", fontSize: "13px", color: vars.color.textDim });
export const srTable = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
});
export const kdcList = style({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "grid",
  gap: "10px",
});
export const kdcRow = style({
  display: "grid",
  gridTemplateColumns: "96px 1fr auto",
  alignItems: "center",
  gap: "12px",
  fontSize: "14px",
});
export const kdcName = style({ whiteSpace: "nowrap" });
export const kdcTrack = style({ height: "8px", background: "rgba(198,245,255,0.08)" });
export const kdcFill = style({
  display: "block",
  height: "100%",
  background: vars.color.text,
  boxShadow: `0 0 8px ${vars.color.glow}`,
});
export const kdcValue = style({
  color: vars.color.textDim,
  fontSize: "13px",
  whiteSpace: "nowrap",
});
export const simpleList = style({ listStyle: "none", margin: 0, padding: 0 });
export const simpleItem = style({
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "12px",
  padding: "10px 0",
  borderBottom: `1px solid ${vars.color.line}`,
});
export const muted = style({ color: vars.color.textDim, fontSize: "13px" });

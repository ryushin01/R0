import { vars } from "@r0/ui/theme";
import { globalStyle, style } from "@vanilla-extract/css";

export const shell = style({
  position: "relative",
  zIndex: 1,
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
});
export const layout = style({ flex: 1, background: "transparent" });
export const sider = style({
  position: "relative",
  borderRight: `1px solid ${vars.color.line}`,
  minHeight: "100%",
});
/** 사이드바 오른쪽 경계에 걸친 폭 조절 손잡이(맞힘 영역 24px의 가운데가 경계선) */
export const resize = style({
  selectors: {
    [`${sider} &`]: {
      position: "absolute",
      top: 0,
      bottom: 0,
      right: "-13px",
      zIndex: 2,
    },
  },
});
export const brand = style({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "20px 20px 24px",
  color: vars.color.text,
  textDecoration: "none",
  filter: "drop-shadow(0 0 6px rgba(46,160,210,0.45))",
});
export const brandText = style({
  fontFamily: vars.font.display,
  fontSize: "11px",
  letterSpacing: "0.36em",
  textTransform: "uppercase",
  lineHeight: 1.6,
});
export const siderFoot = style({
  display: "grid",
  gap: "6px",
  padding: "24px",
  fontSize: "13px",
});
globalStyle(`${siderFoot} a`, {
  color: vars.color.textDim,
  minHeight: "32px",
  display: "inline-flex",
  alignItems: "center",
});
export const inner = style({ background: "transparent" });
export const header = style({
  display: "flex",
  justifyContent: "flex-end",
  alignItems: "center",
  gap: "16px",
  paddingInline: "24px",
  borderBottom: `1px solid ${vars.color.line}`,
  backdropFilter: "blur(6px)",
});
export const who = style({ color: vars.color.textDim, fontSize: "14px", letterSpacing: "0.06em" });
export const content = style({ padding: "28px clamp(16px, 3vw, 40px) 64px", outline: "none" });

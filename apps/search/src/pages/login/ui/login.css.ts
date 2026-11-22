import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const page = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "24px",
  padding: "64px 16px 96px",
  textAlign: "center",
});

export const title = style({
  margin: 0,
  fontFamily: vars.font.display,
  fontWeight: 400,
  fontSize: "clamp(22px, 3vw, 36px)",
  letterSpacing: "0.42em",
  textIndent: "0.42em",
  textTransform: "uppercase",
});

export const lead = style({ margin: "0 0 8px", color: vars.color.textDim, maxWidth: "440px" });

import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const shell = style({
  position: "relative",
  zIndex: 1,
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
});

export const header = style({
  position: "sticky",
  top: 0,
  zIndex: 10,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  padding: "16px clamp(16px, 2vw, 26px)",
  background: "linear-gradient(rgba(5,8,11,0.92), rgba(5,8,11,0.55) 70%, transparent)",
});

export const brand = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "12px",
  textDecoration: "none",
  color: vars.color.text,
  filter: "drop-shadow(0 0 6px rgba(46,160,210,0.45))",
});

export const brandText = style({
  fontFamily: vars.font.display,
  fontSize: "13px",
  letterSpacing: "0.42em",
  textTransform: "uppercase",
  "@media": { "(max-width: 560px)": { display: "none" } },
});

export const nav = style({ display: "flex", alignItems: "center", gap: "clamp(4px, 1.2vw, 18px)" });

export const navLink = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: vars.size.tap,
  padding: "0 8px",
  color: vars.color.text,
  fontSize: "14px",
  letterSpacing: "0.2em",
  textDecoration: "none",
  opacity: 0.75,
  selectors: {
    "&:hover": { opacity: 1 },
    "&[aria-current='page']": {
      opacity: 1,
      textDecoration: "underline 1px",
      textUnderlineOffset: "0.45em",
    },
  },
});

export const main = style({ flex: 1, position: "relative" });

export const footer = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "8px 24px",
  padding: "20px clamp(16px, 2vw, 26px)",
  color: "rgba(233,230,226,0.78)",
  fontSize: "12px",
  letterSpacing: "0.12em",
  textTransform: "uppercase",
});

export const footerLinks = style({ display: "flex", gap: "20px", flexWrap: "wrap" });

export const footerLink = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "32px",
  color: "inherit",
  textDecoration: "underline 1px",
  textUnderlineOffset: "0.35em",
  selectors: { "&:hover": { color: vars.color.textBright } },
});

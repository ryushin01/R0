import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const page = style({
  width: `min(${vars.size.content}, 100%)`,
  margin: "0 auto",
  padding: "24px clamp(16px, 3vw, 32px) 64px",
});

export const heading = style({
  margin: "8px 0 24px",
  fontFamily: vars.font.display,
  fontWeight: 400,
  fontSize: "clamp(20px, 2.6vw, 30px)",
  letterSpacing: "0.32em",
  textTransform: "uppercase",
});

export const layout = style({
  display: "grid",
  gap: "32px",
  marginTop: "28px",
  "@media": { "(min-width: 900px)": { gridTemplateColumns: "260px 1fr", gap: "48px" } },
});

export const filters = style({
  "@media": { "(min-width: 900px)": { position: "sticky", top: "96px", alignSelf: "start" } },
});

export const details = style({
  border: `1px solid ${vars.color.line}`,
  padding: "4px 16px",
  "@media": { "(min-width: 900px)": { border: 0, padding: 0 } },
});

export const summary = style({
  minHeight: vars.size.tap,
  display: "flex",
  alignItems: "center",
  cursor: "pointer",
  letterSpacing: "0.2em",
  fontSize: "13px",
  "@media": { "(min-width: 900px)": { display: "none" } },
});

export const resultHead = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  alignItems: "baseline",
  gap: "8px",
  paddingBottom: "12px",
  borderBottom: `1px solid ${vars.color.lineStrong}`,
});

export const count = style({ margin: 0, fontSize: "15px", letterSpacing: "0.06em" });

export const empty = style({ padding: "48px 0", color: vars.color.textDim });

export const pager = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "8px",
  justifyContent: "center",
  marginTop: "32px",
});

export const pageLink = style({
  display: "inline-grid",
  placeItems: "center",
  minWidth: vars.size.tap,
  minHeight: vars.size.tap,
  padding: "0 10px",
  border: `1px solid ${vars.color.line}`,
  color: vars.color.text,
  textDecoration: "none",
  selectors: {
    "&[aria-current='page']": {
      borderColor: vars.color.text,
      background: vars.color.panelStrong,
      color: vars.color.textBright,
    },
    "&:hover": { borderColor: vars.color.lineStrong },
  },
});

/** 쪽 번호 사이를 줄인 자리(…) */
export const gap = style({
  display: "inline-grid",
  placeItems: "center",
  minWidth: "24px",
  minHeight: vars.size.tap,
  color: vars.color.textDim,
});

export const list = style({ listStyle: "none", margin: 0, padding: 0 });

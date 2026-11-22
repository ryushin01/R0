import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const page = style({
  width: `min(${vars.size.content}, 100%)`,
  margin: "0 auto",
  padding: "24px clamp(16px, 3vw, 32px) 64px",
});

export const back = style({ color: vars.color.text, fontSize: "14px", letterSpacing: "0.12em" });

export const top = style({
  display: "grid",
  gap: "32px",
  marginTop: "24px",
  "@media": { "(min-width: 820px)": { gridTemplateColumns: "240px 1fr", gap: "56px" } },
});

export const coverWrap = style({ maxWidth: "240px" });

export const label = style({
  margin: 0,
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

export const title = style({
  margin: "14px 0 8px",
  fontSize: "clamp(28px, 4vw, 46px)",
  fontWeight: 700,
  lineHeight: 1.2,
  color: vars.color.textBright,
  letterSpacing: "0.01em",
});

export const author = style({ margin: 0, fontSize: "18px", textShadow: vars.shadow.log });

export const dl = style({
  display: "grid",
  gridTemplateColumns: "max-content 1fr",
  gap: "8px 20px",
  margin: "28px 0",
  fontSize: "15px",
});

export const dt = style({ color: vars.color.textDim, letterSpacing: "0.08em" });
export const dd = style({ margin: 0 });

export const shelfNote = style({
  margin: "0 0 20px",
  padding: "14px 16px",
  borderLeft: `2px solid ${vars.color.ok}`,
  background: "rgba(159, 240, 196, 0.06)",
});

export const section = style({ marginTop: "56px" });

export const h2 = style({
  margin: "0 0 16px",
  fontSize: "13px",
  fontWeight: 500,
  letterSpacing: "0.32em",
  textTransform: "uppercase",
});

export const tableWrap = style({ overflowX: "auto" });

export const table = style({
  width: "100%",
  borderCollapse: "collapse",
  fontSize: "15px",
  minWidth: "560px",
});

export const th = style({
  textAlign: "left",
  padding: "10px 12px",
  borderBottom: `1px solid ${vars.color.lineStrong}`,
  fontWeight: 500,
  fontSize: "12px",
  letterSpacing: "0.16em",
  color: vars.color.textDim,
});

export const td = style({ padding: "12px", borderBottom: `1px solid ${vars.color.line}` });

export const related = style({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
  gap: "24px",
});

export const relatedLink = style({
  display: "grid",
  gap: "8px",
  color: vars.color.text,
  textDecoration: "none",
  fontSize: "14px",
});

export const source = style({ marginTop: "40px", fontSize: "13px", color: vars.color.textDim });

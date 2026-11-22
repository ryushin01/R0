import { vars } from "@r0/ui/theme";
import { globalStyle, style } from "@vanilla-extract/css";

export const row = style({
  display: "grid",
  gridTemplateColumns: "84px 1fr",
  gap: "20px",
  padding: "20px 0",
  borderBottom: `1px solid ${vars.color.line}`,
  "@media": { "(min-width: 720px)": { gridTemplateColumns: "112px 1fr auto" } },
});

export const title = style({
  margin: 0,
  fontSize: "19px",
  fontWeight: 700,
  lineHeight: 1.35,
  letterSpacing: "0.01em",
});

export const titleLink = style({
  color: vars.color.textBright,
  textDecoration: "none",
  textShadow: vars.shadow.soft,
  selectors: {
    "&:hover": { textDecoration: "underline", textUnderlineOffset: "0.25em" },
    // 줄 전체를 누를 수 있게(제목 링크 하나로)
    "&::after": { content: '""', position: "absolute", inset: 0 },
  },
});

export const card = style({ position: "relative" });

export const meta = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "4px 0",
  margin: "8px 0 0",
  color: vars.color.textDim,
  fontSize: "14px",
});

globalStyle(`${meta} > span + span`, {
  marginLeft: "10px",
  paddingLeft: "10px",
  borderLeft: `1px solid ${vars.color.lineStrong}`,
});

export const metaAuthor = style({ color: vars.color.text, fontWeight: 700 });

export const side = style({
  gridColumn: "2",
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  alignItems: "flex-start",
  "@media": {
    "(min-width: 720px)": { gridColumn: "3", alignItems: "flex-end", textAlign: "right" },
  },
});

export const badge = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  fontSize: "13px",
  letterSpacing: "0.08em",
  whiteSpace: "nowrap",
  selectors: {
    "&::before": {
      content: '""',
      width: "8px",
      height: "8px",
      background: "currentColor",
      boxShadow: "0 0 6px currentColor",
    },
  },
});

export const ok = style({ color: vars.color.ok });
export const busy = style({ color: vars.color.warn });
export const none = style({ color: vars.color.textDim });

export const kdcTag = style({
  fontSize: "11px",
  letterSpacing: "0.28em",
  color: vars.color.text,
  opacity: 0.85,
});

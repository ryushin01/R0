import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const threadButton = style({
  position: "relative",
  display: "grid",
  gap: "2px",
  width: "100%",
  padding: "12px 48px 12px 16px",
  border: 0,
  borderLeft: "2px solid transparent",
  background: "transparent",
  color: vars.color.textBright,
  textAlign: "left",
  cursor: "pointer",
  selectors: {
    "&[aria-current='true']": {
      borderLeftColor: vars.color.text,
      background: "rgba(127,220,240,0.08)",
    },
    "&:hover": { background: "rgba(127,220,240,0.05)" },
  },
});
export const threadName = style({ fontWeight: 700 });
export const threadLast = style({
  color: vars.color.textDim,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
export const muted = style({ color: vars.color.textDim, fontSize: "12px", fontWeight: 400 });
export const badge = style({
  position: "absolute",
  right: "16px",
  top: "50%",
  transform: "translateY(-50%)",
});
export const log = style({
  display: "flex",
  flexDirection: "column",
  gap: "14px",
  height: "min(56vh, 520px)",
  overflowY: "auto",
  paddingRight: "6px",
});
const side = { display: "flex", flexDirection: "column", gap: "4px", maxWidth: "78%" } as const;
export const mine = style({ ...side, alignSelf: "flex-end", alignItems: "flex-end" });
export const theirs = style({ ...side, alignSelf: "flex-start", alignItems: "flex-start" });
export const bubble = style({
  padding: "10px 14px",
  border: `1px solid ${vars.color.line}`,
  background: vars.color.panel,
  whiteSpace: "pre-wrap",
  selectors: {
    [`${mine} &`]: { background: "rgba(127,220,240,0.14)", borderColor: "rgba(127,220,240,0.45)" },
  },
});
export const image = style({ display: "block", maxWidth: "240px", marginBottom: "6px" });
export const meta = style({ fontSize: "12px", color: vars.color.textDim });
export const composer = style({
  display: "flex",
  gap: "8px",
  marginTop: "16px",
  alignItems: "flex-end",
});

/** 화면에는 보이지 않고 스크린리더만 읽는 글 */
export const srOnly = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  margin: "-1px",
  padding: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
});

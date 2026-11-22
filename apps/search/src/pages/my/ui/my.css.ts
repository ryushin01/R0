import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const page = style({
  width: `min(960px, 100%)`,
  margin: "0 auto",
  padding: "24px clamp(16px, 3vw, 32px) 64px",
});

export const title = style({
  margin: "8px 0 4px",
  fontFamily: vars.font.display,
  fontWeight: 400,
  fontSize: "clamp(20px, 2.6vw, 30px)",
  letterSpacing: "0.32em",
  textTransform: "uppercase",
});

export const who = style({ margin: "0 0 32px", color: vars.color.textDim });

export const section = style({ marginTop: "40px" });

export const h2 = style({
  margin: "0 0 12px",
  fontSize: "13px",
  fontWeight: 500,
  letterSpacing: "0.32em",
  textTransform: "uppercase",
});

export const list = style({ listStyle: "none", margin: 0, padding: 0 });

export const item = style({
  display: "grid",
  gridTemplateColumns: "1fr auto",
  gap: "8px 16px",
  alignItems: "center",
  padding: "16px 0",
  borderBottom: `1px solid ${vars.color.line}`,
});

export const itemTitle = style({
  color: vars.color.textBright,
  fontWeight: 700,
  textDecoration: "none",
});

export const meta = style({ margin: "4px 0 0", color: vars.color.textDim, fontSize: "14px" });

export const due = style({ fontVariantNumeric: "tabular-nums", letterSpacing: "0.08em" });
export const late = style({ color: vars.color.danger });
export const ready = style({ color: vars.color.ok });

export const empty = style({ color: vars.color.textDim, padding: "16px 0" });

export const message = style({ minHeight: "1.6em", margin: "8px 0 0" });

export const suspended = style({
  padding: "12px 16px",
  border: `1px solid ${vars.color.danger}`,
  color: vars.color.danger,
});

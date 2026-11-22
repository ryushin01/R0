import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const list = style({ listStyle: "none", margin: 0, padding: 0 });
export const item = style({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "12px 0",
  borderBottom: `1px solid ${vars.color.line}`,
  selectors: { "&:last-child": { borderBottom: 0 } },
});
export const empty = style({ margin: 0, padding: "16px 0", color: vars.color.textDim });

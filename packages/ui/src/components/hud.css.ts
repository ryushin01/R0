import { style } from "@vanilla-extract/css";
import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";

import { vars } from "../theme.css.ts";

const corner = {
  content: '""',
  position: "absolute",
  width: "0.85em",
  height: "0.85em",
  border: "0 solid",
  borderColor: vars.color.text,
  pointerEvents: "none",
  transition: `width 0.3s ${vars.ease.out}, height 0.3s ${vars.ease.out}`,
} as const;

/**
 * HUD 버튼: 반투명 유리판 + 안쪽 빛, 왼쪽 위·오른쪽 아래 모서리 꺾쇠가
 * 마우스를 올리거나 초점을 받으면 테두리 전체로 자라난다.
 */
export const hudButton = recipe({
  base: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "0.6em",
    minHeight: vars.size.tap,
    padding: "0.85em 2.1em",
    border: `1px solid ${vars.color.line}`,
    background: "rgba(174, 244, 251, 0.09)",
    boxShadow: vars.shadow.insetGlow,
    color: vars.color.text,
    fontFamily: vars.font.body,
    fontSize: "14px",
    fontWeight: 500,
    letterSpacing: "0.3em",
    textIndent: "0.3em",
    textTransform: "uppercase",
    textDecoration: "none",
    whiteSpace: "nowrap",
    cursor: "pointer",
    transition: "border-color .2s, box-shadow .2s, background-color .2s, color .2s",
    selectors: {
      "&::before": {
        ...corner,
        top: "-1px",
        left: "-1px",
        borderTopWidth: "2px",
        borderLeftWidth: "2px",
      },
      "&::after": {
        ...corner,
        right: "-1px",
        bottom: "-1px",
        borderRightWidth: "2px",
        borderBottomWidth: "2px",
      },
      "&:hover::before, &:hover::after, &:focus-visible::before, &:focus-visible::after": {
        width: "calc(100% + 2px)",
        height: "calc(100% + 2px)",
      },
      "&:hover": { background: "rgba(174, 244, 251, 0.14)", color: vars.color.textBright },
      "&:disabled, &[aria-disabled='true']": {
        cursor: "not-allowed",
        opacity: 0.5,
      },
      "&:disabled::before, &:disabled::after": { width: "0.85em", height: "0.85em" },
    },
  },
  variants: {
    size: {
      sm: { minHeight: "36px", padding: "0.5em 1.2em", fontSize: "12px", letterSpacing: "0.2em" },
      md: {},
      lg: { padding: "1em 2.6em", fontSize: "15px" },
    },
    tone: {
      default: {},
      accent: {
        borderColor: "rgba(240, 180, 154, 0.45)",
        color: vars.color.accent,
        selectors: { "&::before, &::after": { borderColor: vars.color.accent } },
      },
      danger: {
        borderColor: "rgba(255, 180, 168, 0.45)",
        color: vars.color.danger,
        selectors: { "&::before, &::after": { borderColor: vars.color.danger } },
      },
      quiet: {
        background: "transparent",
        boxShadow: "none",
        borderColor: "transparent",
        letterSpacing: "0.2em",
        selectors: { "&::before, &::after": { opacity: 0.7 } },
      },
    },
    block: { true: { width: "100%" } },
  },
  defaultVariants: { size: "md", tone: "default", block: false },
});

export type HudButtonVariants = RecipeVariants<typeof hudButton>;

/** 꺾쇠 모서리가 있는 패널(가만히 있는 HUD 틀) */
export const hudPanel = style({
  position: "relative",
  border: `1px solid ${vars.color.line}`,
  background: vars.color.panel,
  boxShadow: vars.shadow.insetGlow,
  selectors: {
    "&::before": {
      ...corner,
      top: "-1px",
      left: "-1px",
      borderTopWidth: "2px",
      borderLeftWidth: "2px",
    },
    "&::after": {
      ...corner,
      right: "-1px",
      bottom: "-1px",
      borderRightWidth: "2px",
      borderBottomWidth: "2px",
    },
  },
});

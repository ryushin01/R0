// [파일 설명] HUD 버튼·패널의 스타일(stanza27 연출): 반투명 판, 안쪽 빛, 모서리 꺾쇠
import { style } from "@vanilla-extract/css";
import { recipe, type RecipeVariants } from "@vanilla-extract/recipes";

import { vars } from "../theme.css.ts";

// 모서리 꺾쇠 공통 모양. 테두리 두 변만 2px로 그려 ㄱ자를 만듭니다.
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

// recipe: 크기·색·꽉 참 같은 선택지(variants)마다 클래스를 미리 만들어 두고 hudButton({ size: "sm" })처럼 고르는 vanilla-extract 도구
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
    // 자간만큼 들여 써서 글자가 가운데에 오게 합니다.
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
      // 마우스를 올리거나 키보드 초점을 받으면 꺾쇠가 테두리 전체로 자라납니다(초점 표시를 겸함).
      "&:hover::before, &:hover::after, &:focus-visible::before, &:focus-visible::after": {
        width: "calc(100% + 2px)",
        height: "calc(100% + 2px)",
      },
      "&:hover": { background: "rgba(174, 244, 251, 0.14)", color: vars.color.textBright },
      // 꺼진 버튼은 흐리게 하고 꺾쇠가 자라지 않게 합니다.
      "&:disabled, &[aria-disabled='true']": {
        cursor: "not-allowed",
        opacity: 0.5,
      },
      "&:disabled::before, &:disabled::after": { width: "0.85em", height: "0.85em" },
    },
  },
  variants: {
    size: {
      // 작은 버튼도 36px(조작 크기 최소 24px 이상)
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
    // block: true면 부모 너비를 꽉 채웁니다.
    block: { true: { width: "100%" } },
  },
  defaultVariants: { size: "md", tone: "default", block: false },
});

// 선택지 타입을 recipe에서 뽑아 HudButton의 props 타입으로 씁니다.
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

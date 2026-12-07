// R0 색·글꼴·간격 토큰과 전역 스타일. 깊은 우주의 검은 바탕, 얼음빛 글자, 빛 번짐(글로)을 쓴다.
import { createGlobalTheme, globalStyle } from "@vanilla-extract/css";

export const vars = createGlobalTheme(":root", {
  color: {
    bg: "#05080b",
    bgRaised: "#0b0f14",
    panel: "rgba(174, 244, 251, 0.06)",
    panelStrong: "rgba(174, 244, 251, 0.12)",
    text: "#c6f5ff",
    textBright: "#effdff",
    /** 본문 보조 글자(바탕 대비 7:1 이상) */
    textDim: "rgba(235, 215, 210, 0.78)",
    line: "rgba(233, 230, 226, 0.22)",
    lineStrong: "rgba(198, 245, 255, 0.55)",
    accent: "#f0b49a",
    glow: "#2ea0d2",
    danger: "#ffb4a8",
    ok: "#9ff0c4",
    warn: "#ffd88a",
  },
  font: {
    // 화면(검색·어드민)마다 `@r0/ui/fonts/*`가 `--r0-font-*`를 정한다.
    display: "var(--r0-font-display)",
    body: "var(--r0-font-body)",
    mono: 'ui-monospace, "SFMono-Regular", Menlo, monospace',
  },
  shadow: {
    // 위아래로 겹친 잔상과 푸른 빛 번짐(로그 글자)
    log: "0 7px 2.8px rgba(198,245,255,0.10), 0 -7px 2.8px rgba(198,245,255,0.10), 0 14px 5.6px rgba(198,245,255,0.05), 0 -14px 5.6px rgba(198,245,255,0.05), 0 0 .25em rgba(160,240,255,0.375), 0 0 .9em rgba(60,180,255,0.275), 0 0 1.2em rgba(40,140,255,0.175)",
    soft: "0 0 .3em rgba(160,240,255,0.35), 0 0 1em rgba(60,180,255,0.2)",
    insetGlow: "inset 0 0 10px rgba(233, 230, 226, 0.12)",
  },
  ease: {
    out: "cubic-bezier(0.2, 0.7, 0.3, 1)",
  },
  size: {
    tap: "44px",
    content: "1120px",
  },
});

globalStyle("*, *::before, *::after", { boxSizing: "border-box" });

globalStyle("html", {
  colorScheme: "dark",
  WebkitTextSizeAdjust: "100%",
  scrollBehavior: "smooth",
  "@media": { "(prefers-reduced-motion: reduce)": { scrollBehavior: "auto" } },
});

globalStyle("body", {
  margin: 0,
  minHeight: "100vh",
  background: vars.color.bg,
  color: vars.color.text,
  fontFamily: vars.font.body,
  fontSize: "16px",
  lineHeight: 1.6,
  WebkitFontSmoothing: "antialiased",
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
});

globalStyle("a", { color: "inherit" });

globalStyle(":focus-visible", {
  outline: `1px solid ${vars.color.accent}`,
  outlineOffset: "3px",
});

globalStyle("::selection", {
  background: "rgba(46, 160, 210, 0.45)",
  color: vars.color.textBright,
});

globalStyle("button, input, select, textarea", { font: "inherit", color: "inherit" });

globalStyle("*", {
  "@media": {
    "(prefers-reduced-motion: reduce)": {
      animationDuration: "0.01ms !important",
      animationIterationCount: "1 !important",
      transitionDuration: "0.01ms !important",
    },
  },
});

// 화면 전환(View Transitions)의 잔상 애니메이션도 "동작 줄이기"면 끈다(위 * 규칙은 의사 요소에 닿지 않음).
globalStyle("::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*)", {
  "@media": { "(prefers-reduced-motion: reduce)": { animation: "none !important" } },
});

// R0 색·글꼴·간격 토큰과 전역 스타일. 깊은 우주의 검은 바탕, 얼음빛 글자, 빛 번짐(글로)을 쓴다.
import { createGlobalTheme, globalStyle } from "@vanilla-extract/css";

// createGlobalTheme: :root에 CSS 변수(--color-bg 같은 이름이 해시로 붙음)를 만들고, vars.color.bg처럼 타입 있는 이름으로 가리킵니다.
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
    // 조작 크기 기준 44px(WCAG 권장)
    tap: "44px",
    content: "1120px",
  },
});

// 너비·높이에 테두리·안쪽 여백을 포함해 계산합니다(크기 맞추기가 쉬움).
globalStyle("*, *::before, *::after", { boxSizing: "border-box" });

globalStyle("html", {
  // 브라우저 기본 요소(스크롤바·폼)도 어두운 테마로 그립니다.
  colorScheme: "dark",
  // 휴대폰을 가로로 돌렸을 때 글자가 멋대로 커지지 않게 합니다.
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
  // 한국어는 낱말(어절) 중간에서 줄을 바꾸지 않고, 아주 긴 주소 같은 글자는 어디서든 줄을 바꿔 넘치지 않게 합니다.
  wordBreak: "keep-all",
  overflowWrap: "anywhere",
});

globalStyle("a", { color: "inherit" });

// 키보드 초점에만 외곽선을 보입니다(WCAG 2.4.7). 마우스 클릭에는 보이지 않습니다.
globalStyle(":focus-visible", {
  outline: `1px solid ${vars.color.accent}`,
  outlineOffset: "3px",
});

globalStyle("::selection", {
  background: "rgba(46, 160, 210, 0.45)",
  color: vars.color.textBright,
});

// 폼 요소는 기본 글꼴 대신 페이지 글꼴·색을 이어받습니다.
globalStyle("button, input, select, textarea", { font: "inherit", color: "inherit" });

// "동작 줄이기"를 켠 사용자에게는 모든 애니메이션·전환을 사실상 즉시 끝냅니다(0이면 animationend가 오지 않는 브라우저가 있어 0.01ms).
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

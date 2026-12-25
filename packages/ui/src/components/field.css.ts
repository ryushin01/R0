// [파일 설명] 공통 입력 필드(Field.tsx)의 스타일: 레이블, 입력칸, 도움말·오류, 직접 그린 체크박스
import { style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

export const field = style({ display: "flex", flexDirection: "column", gap: "6px" });

export const label = style({
  fontSize: "12px",
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: vars.color.text,
});

export const input = style({
  minHeight: vars.size.tap,
  width: "100%",
  padding: "10px 14px",
  border: `1px solid ${vars.color.line}`,
  background: "rgba(5, 8, 11, 0.7)",
  color: vars.color.textBright,
  // 16px 미만이면 iOS Safari가 입력할 때 화면을 확대합니다.
  fontSize: "16px",
  letterSpacing: "0.02em",
  borderRadius: 0,
  transition: "border-color .2s, box-shadow .2s",
  selectors: {
    "&::placeholder": { color: "rgba(198, 245, 255, 0.55)" },
    "&:hover": { borderColor: vars.color.lineStrong },
    "&:focus-visible": {
      outline: `1px solid ${vars.color.accent}`,
      outlineOffset: "2px",
      borderColor: vars.color.text,
      boxShadow: "0 0 0 3px rgba(46,160,210,0.25)",
    },
    // aria-invalid가 붙은 칸은 테두리를 위험 색으로(상태를 접근성 속성으로 꾸며 둘이 어긋나지 않게)
    "&[aria-invalid='true']": { borderColor: vars.color.danger },
  },
});

// 선택 상자: 브라우저 기본 화살표는 위치를 맞출 수 없어 지우고, 오른쪽에서 14px 떨어진 화살표를 그립니다.
export const select = style([
  input,
  {
    appearance: "none",
    // 직접 그리면 위아래 여백까지 적용되어 높이가 늘어나므로, 기본 모양 때와 같은 최소 높이(44px)만 씁니다.
    paddingTop: 0,
    paddingBottom: 0,
    paddingRight: "40px",
    // 두 개의 45도 삼각형을 붙여 아래를 향한 화살표를 만듭니다(CSP와 무관하게 그림 파일이 필요 없음).
    backgroundImage: `linear-gradient(45deg, transparent 50%, ${vars.color.text} 50%), linear-gradient(135deg, ${vars.color.text} 50%, transparent 50%)`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: "calc(100% - 20px) 52%, calc(100% - 14px) 52%",
    backgroundSize: "6px 6px",
    // 강제 색 모드에서는 운영 체제가 그리는 기본 모양으로 되돌립니다.
    "@media": {
      "(forced-colors: active)": {
        appearance: "auto",
        backgroundImage: "none",
        paddingRight: "14px",
      },
    },
  },
]);

export const hint = style({ fontSize: "13px", color: vars.color.textDim });
export const error = style({ fontSize: "13px", color: vars.color.danger });

export const check = style({
  display: "flex",
  alignItems: "center",
  gap: "10px",
  minHeight: vars.size.tap,
  cursor: "pointer",
  fontSize: "15px",
});

export const checkbox = style({
  // 브라우저 기본 체크박스 모양을 지우고 직접 그립니다(input은 그대로라 키보드·스크린리더 동작은 같음).
  appearance: "none",
  flex: "0 0 auto",
  width: "20px",
  height: "20px",
  margin: 0,
  border: `1px solid ${vars.color.lineStrong}`,
  background: "transparent",
  display: "grid",
  placeItems: "center",
  cursor: "pointer",
  selectors: {
    "&:checked": { background: vars.color.text, boxShadow: `0 0 8px ${vars.color.glow}` },
    // 체크되면 ::after로 회전한 ㄴ자 선을 그려 체크 표시를 만듭니다.
    "&:checked::after": {
      content: '""',
      width: "10px",
      height: "6px",
      borderLeft: `2px solid ${vars.color.bg}`,
      borderBottom: `2px solid ${vars.color.bg}`,
      transform: "translateY(-1px) rotate(-45deg)",
    },
  },
});

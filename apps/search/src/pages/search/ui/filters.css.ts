// [파일 설명] 검색 필터(FilterPanel)의 스타일. vanilla-extract는 .css.ts 파일을 빌드할 때 진짜 CSS 파일로 바꾸므로 실행 중 비용이 없습니다.
// vars: 공통 디자인 토큰(색·글꼴·크기)을 가리키는 CSS 변수들. 값을 직접 적지 않고 토큰을 써서 두 앱의 톤을 맞춥니다.
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const panel = style({ display: "flex", flexDirection: "column", gap: "28px" });

// fieldset의 브라우저 기본 테두리·여백을 지우고, minWidth: 0으로 내용이 길어도 칸 밖으로 넘치지 않게 합니다(fieldset은 기본이 min-content).
export const fieldset = style({ margin: 0, padding: 0, border: 0, minWidth: 0 });

export const legend = style({
  padding: 0,
  marginBottom: "10px",
  fontSize: "11px",
  letterSpacing: "0.32em",
  textTransform: "uppercase",
  display: "flex",
  alignItems: "center",
  gap: "10px",
  // ::before로 묶음 이름 앞에 빛나는 작은 네모(LOG 머리글 연출)를 그립니다. 글자색(currentColor)을 따라갑니다.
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

export const checks = style({ display: "grid", gridTemplateColumns: "1fr", gap: 0 });

export const count = style({ color: vars.color.textDim, fontSize: "13px" });

export const years = style({
  display: "flex",
  alignItems: "flex-end",
  gap: "10px",
  flexWrap: "wrap",
});

export const yearLabel = style({
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  fontSize: "13px",
  color: vars.color.textDim,
});

export const yearInput = style({
  width: "88px",
  // 조작 크기 기준(vars.size.tap, 44px)을 높이 최소값으로 써서 손가락으로 누르기 쉽게 합니다.
  minHeight: vars.size.tap,
  padding: "8px 10px",
  border: `1px solid ${vars.color.line}`,
  background: "rgba(5,8,11,0.7)",
  color: vars.color.textBright,
  // 16px 미만이면 iOS Safari가 입력할 때 화면을 확대하므로 16px로 둡니다.
  fontSize: "16px",
  borderRadius: 0,
  // aria-invalid가 붙은 칸은 테두리를 위험 색으로. 상태를 클래스가 아닌 접근성 속성으로 꾸며 둘이 어긋나지 않게 합니다.
  selectors: { "&[aria-invalid='true']": { borderColor: vars.color.danger } },
});

export const error = style({ margin: "8px 0 0", color: vars.color.danger, fontSize: "13px" });

export const decades = style({ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "12px" });

export const decade = style({
  // 연대 버튼은 보조 조작이라 32px(최소 기준 24px 이상)
  minHeight: "32px",
  padding: "4px 10px",
  border: `1px solid ${vars.color.line}`,
  background: "transparent",
  color: vars.color.text,
  fontSize: "13px",
  cursor: "pointer",
  selectors: {
    // 눌린 연대(aria-pressed="true")를 강조
    "&[aria-pressed='true']": {
      background: vars.color.panelStrong,
      borderColor: vars.color.text,
      color: vars.color.textBright,
    },
    "&:hover": { borderColor: vars.color.lineStrong },
  },
});

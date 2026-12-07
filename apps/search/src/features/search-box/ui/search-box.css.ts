// [파일 설명] 검색창(SearchBox)의 스타일. 첫 화면의 큰 검색창(lg)과 검색 결과 위의 보통 검색창(md) 두 가지입니다.
import { vars } from "@r0/ui/theme";
// styleVariants: 이름별로 조금씩 다른 클래스 묶음을 한 번에 만듭니다(form.lg, form.md).
import { style, styleVariants } from "@vanilla-extract/css";

const base = style({ display: "flex", flexDirection: "column", gap: "10px", width: "100%" });

export const form = styleVariants({
  // 배열은 여러 스타일을 합칩니다: 공통(base) + 큰 검색창만의 너비·가운데 정렬
  lg: [base, { maxWidth: "720px", margin: "0 auto" }],
  md: [base],
});

export const label = style({
  fontSize: "11px",
  letterSpacing: "0.4em",
  textTransform: "uppercase",
  color: "rgba(198, 245, 255, 0.8)",
});

export const row = style({ display: "flex", gap: "12px", flexWrap: "wrap" });

export const input = style({
  // flex 줄임표기(늘어남 1, 줄어듦 1, 기준 240px): 좁아지면 버튼이 다음 줄로 내려가고 입력칸이 한 줄을 차지합니다.
  flex: "1 1 240px",
  minHeight: "52px",
  padding: "12px 18px",
  border: `1px solid ${vars.color.line}`,
  background: "rgba(5, 8, 11, 0.72)",
  boxShadow: vars.shadow.insetGlow,
  color: vars.color.textBright,
  fontSize: "18px",
  letterSpacing: "0.04em",
  borderRadius: 0,
  selectors: {
    // placeholder는 대비 기준(4.5:1)을 넘는 밝기로 둡니다.
    "&::placeholder": { color: "rgba(198, 245, 255, 0.55)" },
    // 키보드로 초점이 왔을 때만(:focus-visible) 외곽선을 보입니다. 마우스 클릭에는 보이지 않습니다.
    "&:focus-visible": {
      outline: `1px solid ${vars.color.accent}`,
      outlineOffset: "2px",
      borderColor: vars.color.text,
    },
  },
});

export const hint = style({
  margin: 0,
  fontSize: "13px",
  color: vars.color.textDim,
  letterSpacing: "0.04em",
});

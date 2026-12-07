// [파일 설명] SimpleList(의미 있는 ul/li 목록)의 스타일
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

// 목록 기본 점·여백을 지웁니다. 점은 없어도 ul/li라 스크린리더는 "목록, n개 항목"이라 읽습니다.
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

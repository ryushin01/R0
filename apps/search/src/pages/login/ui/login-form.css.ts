// [파일 설명] 로그인 폼(LoginForm)의 스타일: 입력칸 묶음, 폼 오류, 데모 계정 안내
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const wrap = style({
  display: "grid",
  gap: "32px",
  width: "min(420px, 100%)",
  textAlign: "left",
});
export const form = style({ display: "grid", gap: "20px" });
// 폼 전체 오류(예: 비밀번호 틀림)는 위험 색 테두리 상자로 보입니다.
export const formError = style({
  margin: 0,
  padding: "12px 14px",
  border: `1px solid ${vars.color.danger}`,
  color: vars.color.danger,
});
// 데모 계정 안내는 위에 선을 그어 실제 로그인과 구분합니다.
export const demo = style({
  display: "grid",
  gap: "12px",
  paddingTop: "24px",
  borderTop: `1px solid ${vars.color.line}`,
});
export const demoText = style({ margin: 0, color: vars.color.textDim, fontSize: "14px" });

// [파일 설명] 사서 로그인 화면의 스타일: 가운데 정렬 제목·폼·데모 계정 안내·저작자 표기
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const shell = style({
  position: "relative",
  // 별 배경보다 위에 올립니다.
  zIndex: 1,
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
});
export const page = style({
  // 남는 높이를 채우고 내용을 화면 가운데에 둡니다.
  flex: 1,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "20px",
  padding: "48px 16px",
  textAlign: "center",
});
export const title = style({
  margin: 0,
  fontFamily: vars.font.display,
  fontWeight: 400,
  fontSize: "clamp(20px, 3.2vw, 40px)",
  letterSpacing: "0.42em",
  // 자간만큼 들여 써서 가운데 정렬이 오른쪽으로 치우치지 않게 합니다.
  textIndent: "0.42em",
  textTransform: "uppercase",
  color: vars.color.text,
});
export const lead = style({ margin: 0, maxWidth: "460px", color: vars.color.textDim });
export const card = style({
  display: "grid",
  gap: "28px",
  width: "min(420px, 100%)",
  marginTop: "12px",
  textAlign: "left",
});
export const form = style({ display: "grid", gap: "18px" });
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
// 로고 그림의 저작자 표기(무료 벡터 사용 조건)
export const credit = style({ margin: "24px 0 0", fontSize: "12px", color: vars.color.textDim });

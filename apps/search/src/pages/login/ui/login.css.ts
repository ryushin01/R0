// [파일 설명] 로그인 페이지의 배치와 제목 스타일
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const page = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "24px",
  padding: "64px 16px 96px",
  textAlign: "center",
});

export const title = style({
  margin: 0,
  fontFamily: vars.font.display,
  fontWeight: 400,
  fontSize: "clamp(22px, 3vw, 36px)",
  letterSpacing: "0.42em",
  // 자간(letter-spacing)은 글자 뒤에도 붙어 가운데 정렬이 오른쪽으로 치우치므로, 같은 값만큼 들여 써(textIndent) 맞춥니다.
  textIndent: "0.42em",
  textTransform: "uppercase",
});

export const lead = style({ margin: "0 0 8px", color: vars.color.textDim, maxWidth: "440px" });

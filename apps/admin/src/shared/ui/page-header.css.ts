// [파일 설명] 화면 머리(PageHeader)의 스타일
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

// 제목과 오른쪽 버튼을 양 끝에 두고, 좁으면 다음 줄로 내립니다.
export const head = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  alignItems: "flex-end",
  gap: "16px",
  marginBottom: "28px",
});
export const label = style({
  margin: 0,
  display: "flex",
  alignItems: "center",
  gap: "10px",
  fontSize: "11px",
  letterSpacing: "0.32em",
  textTransform: "uppercase",
  color: vars.color.text,
  // 머리글 앞의 빛나는 작은 네모(LOG 머리글 연출)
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
export const title = style({
  margin: "10px 0 0",
  fontSize: "clamp(24px, 2.6vw, 32px)",
  fontWeight: 700,
  color: vars.color.textBright,
  // 제목의 은은한 빛 번짐(CRT 느낌)
  textShadow: vars.shadow.log,
});
export const description = style({
  margin: "8px 0 0",
  color: vars.color.textDim,
  maxWidth: "720px",
});
export const extra = style({ display: "flex", gap: "8px", flexWrap: "wrap" });

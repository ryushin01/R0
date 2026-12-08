// [파일 설명] 대시보드의 스타일: 최근 14일 대출 막대그래프, 분류별 누적 대출 가로 막대, 간단 목록
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const row = style({ marginTop: "16px" });
export const figure = style({ margin: 0 });
// 막대들을 아래쪽에 맞춰 나란히(높이 200px 안에서 값만큼 자람)
export const bars = style({
  display: "flex",
  alignItems: "flex-end",
  gap: "6px",
  height: "200px",
  paddingTop: "20px",
});
export const barCol = style({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "flex-end",
  height: "100%",
  gap: "4px",
  // 막대 칸이 좁아져도 글자 때문에 넘치지 않게 합니다.
  minWidth: 0,
});
export const bar = style({
  width: "100%",
  // 값이 0이어도 2px은 보여 "막대 자리"가 있음을 알립니다.
  minHeight: "2px",
  // 아래에서 위로 밝아지는 빛 막대(HUD 연출)
  background: `linear-gradient(to top, rgba(46,160,210,0.35), ${vars.color.text})`,
  boxShadow: `0 0 10px rgba(46,160,210,0.45)`,
});
export const barValue = style({ fontSize: "12px", color: vars.color.textDim });
export const barLabel = style({
  fontSize: "11px",
  color: vars.color.textDim,
  whiteSpace: "nowrap",
  overflow: "hidden",
});
export const caption = style({ marginTop: "8px", fontSize: "13px", color: vars.color.textDim });
// 그래프와 같은 내용을 스크린리더용 표로 숨겨 둡니다(그림만으로는 값을 알 수 없으므로).
export const srTable = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
});
export const kdcList = style({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "grid",
  gap: "10px",
});
export const kdcRow = style({
  display: "grid",
  // 분류 이름 96px · 막대 · 값 세 칸
  gridTemplateColumns: "96px 1fr auto",
  alignItems: "center",
  gap: "12px",
  fontSize: "14px",
});
export const kdcName = style({ whiteSpace: "nowrap" });
// 막대가 지나갈 바탕 줄과 그 위를 채우는 막대(너비는 화면 코드가 % 로 정함)
export const kdcTrack = style({ height: "8px", background: "rgba(198,245,255,0.08)" });
export const kdcFill = style({
  display: "block",
  height: "100%",
  background: vars.color.text,
  boxShadow: `0 0 8px ${vars.color.glow}`,
});
export const kdcValue = style({
  color: vars.color.textDim,
  fontSize: "13px",
  whiteSpace: "nowrap",
});
export const simpleList = style({ listStyle: "none", margin: 0, padding: 0 });
export const simpleItem = style({
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "12px",
  padding: "10px 0",
  borderBottom: `1px solid ${vars.color.line}`,
});
export const muted = style({ color: vars.color.textDim, fontSize: "13px" });

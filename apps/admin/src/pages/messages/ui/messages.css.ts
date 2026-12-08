// [파일 설명] 사서 문의(대화) 화면의 스타일: 대화 목록 버튼, 말풍선, 입력줄
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const threadButton = style({
  position: "relative",
  display: "grid",
  gap: "2px",
  width: "100%",
  // 오른쪽 48px는 읽지 않은 수 배지 자리
  padding: "12px 48px 12px 16px",
  border: 0,
  borderLeft: "2px solid transparent",
  background: "transparent",
  color: vars.color.textBright,
  textAlign: "left",
  cursor: "pointer",
  selectors: {
    // 지금 연 대화(aria-current="true")는 왼쪽 막대와 배경으로 강조합니다.
    "&[aria-current='true']": {
      borderLeftColor: vars.color.text,
      background: "rgba(127,220,240,0.08)",
    },
    "&:hover": { background: "rgba(127,220,240,0.05)" },
  },
});
export const threadName = style({ fontWeight: 700 });
// 마지막 글은 한 줄로 자르고 넘치면 말줄임표(…)
export const threadLast = style({
  color: vars.color.textDim,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
export const muted = style({ color: vars.color.textDim, fontSize: "12px", fontWeight: 400 });
// 배지를 버튼 오른쪽 가운데에 겹쳐 둡니다(top 50% + 자기 높이의 반만큼 위로).
export const badge = style({
  position: "absolute",
  right: "16px",
  top: "50%",
  transform: "translateY(-50%)",
});
export const log = style({
  display: "flex",
  flexDirection: "column",
  gap: "14px",
  // 대화 기록은 정해진 높이 안에서만 스크롤합니다(화면 높이의 56%와 520px 중 작은 쪽).
  height: "min(56vh, 520px)",
  overflowY: "auto",
  paddingRight: "6px",
});
// 말풍선 한쪽의 공통 모양. 내 글은 오른쪽, 상대 글은 왼쪽에 붙습니다.
const side = { display: "flex", flexDirection: "column", gap: "4px", maxWidth: "78%" } as const;
export const mine = style({ ...side, alignSelf: "flex-end", alignItems: "flex-end" });
export const theirs = style({ ...side, alignSelf: "flex-start", alignItems: "flex-start" });
export const bubble = style({
  padding: "10px 14px",
  border: `1px solid ${vars.color.line}`,
  background: vars.color.panel,
  // pre-wrap: 보낸 글의 줄바꿈·공백을 그대로 보이고, 길면 줄을 바꿉니다.
  whiteSpace: "pre-wrap",
  selectors: {
    // 내 말풍선(mine 안의 bubble)만 하늘색 배경
    [`${mine} &`]: { background: "rgba(127,220,240,0.14)", borderColor: "rgba(127,220,240,0.45)" },
  },
});
export const image = style({ display: "block", maxWidth: "240px", marginBottom: "6px" });
export const meta = style({ fontSize: "12px", color: vars.color.textDim });
export const composer = style({
  display: "flex",
  gap: "8px",
  marginTop: "16px",
  alignItems: "flex-end",
});

// 화면에는 보이지 않고 스크린리더만 읽는 글. display: none과 달리 스크린리더가 읽을 수 있도록 1px 상자 안에 잘라 숨깁니다.
export const srOnly = style({
  position: "absolute",
  width: "1px",
  height: "1px",
  margin: "-1px",
  padding: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
});

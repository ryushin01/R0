// [파일 설명] 검색 결과 화면(SearchPage)의 배치와 쪽 이동 스타일
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const page = style({
  // 콘텐츠 최대 너비와 화면 너비 중 작은 쪽. 넓은 화면에서도 줄이 지나치게 길어지지 않습니다.
  width: `min(${vars.size.content}, 100%)`,
  margin: "0 auto",
  // clamp(최소, 선호, 최대): 화면 너비(vw)에 따라 여백이 늘고 줄되 범위를 벗어나지 않습니다.
  padding: "24px clamp(16px, 3vw, 32px) 64px",
});

export const heading = style({
  margin: "8px 0 24px",
  fontFamily: vars.font.display,
  fontWeight: 400,
  fontSize: "clamp(20px, 2.6vw, 30px)",
  // 넓은 자간 대문자 제목(stanza27 연출)
  letterSpacing: "0.32em",
  textTransform: "uppercase",
});

export const layout = style({
  display: "grid",
  gap: "32px",
  marginTop: "28px",
  // 900px 이상이면 왼쪽 260px 필터 + 오른쪽 결과의 두 칸, 그보다 좁으면 한 칸으로 쌓입니다.
  "@media": { "(min-width: 900px)": { gridTemplateColumns: "260px 1fr", gap: "48px" } },
});

export const filters = style({
  // 넓은 화면에서 필터가 스크롤을 따라오게(sticky) 합니다. top은 머리글 높이만큼 띄운 값입니다.
  "@media": { "(min-width: 900px)": { position: "sticky", top: "96px", alignSelf: "start" } },
});

export const details = style({
  border: `1px solid ${vars.color.line}`,
  padding: "4px 16px",
  // 넓은 화면에서는 접는 상자 테두리를 없애 늘 펼친 필터처럼 보입니다.
  "@media": { "(min-width: 900px)": { border: 0, padding: 0 } },
});

export const summary = style({
  minHeight: vars.size.tap,
  display: "flex",
  alignItems: "center",
  cursor: "pointer",
  letterSpacing: "0.2em",
  fontSize: "13px",
  // 넓은 화면에서는 "필터 열고 닫기" 줄을 숨깁니다(필터가 늘 보이므로).
  "@media": { "(min-width: 900px)": { display: "none" } },
});

export const resultHead = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  alignItems: "baseline",
  gap: "8px",
  paddingBottom: "12px",
  borderBottom: `1px solid ${vars.color.lineStrong}`,
});

export const count = style({ margin: 0, fontSize: "15px", letterSpacing: "0.06em" });

export const empty = style({ padding: "48px 0", color: vars.color.textDim });

export const pager = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "8px",
  justifyContent: "center",
  marginTop: "32px",
});

export const pageLink = style({
  display: "inline-grid",
  placeItems: "center",
  minWidth: vars.size.tap,
  minHeight: vars.size.tap,
  padding: "0 10px",
  border: `1px solid ${vars.color.line}`,
  color: vars.color.text,
  textDecoration: "none",
  selectors: {
    // 지금 쪽(aria-current="page")을 강조
    "&[aria-current='page']": {
      borderColor: vars.color.text,
      background: vars.color.panelStrong,
      color: vars.color.textBright,
    },
    "&:hover": { borderColor: vars.color.lineStrong },
  },
});

export const gap = style({
  display: "inline-grid",
  placeItems: "center",
  minWidth: "24px",
  minHeight: vars.size.tap,
  color: vars.color.textDim,
});

export const list = style({ listStyle: "none", margin: 0, padding: 0 });

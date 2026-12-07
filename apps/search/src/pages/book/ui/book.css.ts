// [파일 설명] 책 상세(BookPage)의 스타일: 경로 표시, 표지·서지·소장 상자, 소개 글, 복본 표, 관련 책
import { vars } from "@r0/ui/theme";
import { globalStyle, style } from "@vanilla-extract/css";

export const page = style({
  width: `min(${vars.size.content}, 100%)`,
  margin: "0 auto",
  padding: "24px clamp(16px, 3vw, 32px) 64px",
});

export const crumbs = style({ fontSize: "13px", color: vars.color.textDim });

export const crumbList = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "0 8px",
  margin: 0,
  padding: 0,
  listStyle: "none",
});

// 경로 표시(홈 › 검색 › 책)의 구분 기호를 CSS로 붙여, 스크린리더가 기호를 읽지 않게 합니다.
globalStyle(`${crumbList} li + li::before`, { content: '"›"', marginRight: "8px" });

// 표지 · 서지 · 소장 상자 3단. 760px 이상은 두 칸(소장 상자는 아래 한 줄), 1080px 이상은 세 칸, 더 좁으면 한 줄씩 쌓입니다.
export const top = style({
  display: "grid",
  gap: "28px",
  marginTop: "20px",
  "@media": {
    "(min-width: 760px)": { gridTemplateColumns: "260px 1fr", gap: "40px" },
    "(min-width: 1080px)": { gridTemplateColumns: "300px 1fr 300px", gap: "48px" },
  },
});

export const stage = style({
  display: "grid",
  placeItems: "center",
  padding: "32px 24px",
  border: `1px solid ${vars.color.line}`,
  background: "rgba(255, 255, 255, 0.04)",
  alignSelf: "start",
});

export const coverWrap = style({ width: "min(200px, 100%)" });

// 긴 제목·ISBN이 격자 칸을 밀어내지 않게 최소 너비를 0으로 둡니다(격자 항목의 기본 최소 너비는 내용 너비).
export const info = style({ minWidth: 0 });

export const title = style({
  margin: 0,
  fontSize: "clamp(26px, 3.6vw, 38px)",
  fontWeight: 700,
  lineHeight: 1.25,
  color: vars.color.textBright,
  letterSpacing: "0.01em",
});

// 저자 · 출판사 · 출간 연도를 가는 세로 줄로 나눠 한 줄에 보여 줍니다. 첫 항목(저자)은 굵게 강조합니다.
export const byline = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "6px 0",
  margin: "14px 0 0",
  fontSize: "16px",
});

globalStyle(`${byline} > span + span`, {
  marginLeft: "12px",
  paddingLeft: "12px",
  borderLeft: `1px solid ${vars.color.lineStrong}`,
});
globalStyle(`${byline} > span:first-child`, { color: vars.color.textBright, fontWeight: 700 });

export const dl = style({
  display: "grid",
  // 정의 목록(dl)을 두 칸 격자로: 왼쪽 항목 이름은 가장 긴 이름만큼, 오른쪽 값은 나머지
  gridTemplateColumns: "max-content 1fr",
  gap: "10px 24px",
  margin: "24px 0 0",
  padding: "20px 0",
  borderTop: `1px solid ${vars.color.line}`,
  borderBottom: `1px solid ${vars.color.line}`,
  fontSize: "15px",
});

export const dt = style({ color: vars.color.textDim });
export const dd = style({ margin: 0 });

export const tabs = style({ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "20px" });

export const tab = style({
  display: "inline-flex",
  alignItems: "center",
  // 탭 링크는 주요 조작이라 44px 높이
  minHeight: "44px",
  padding: "0 16px",
  border: `1px solid ${vars.color.lineStrong}`,
  color: vars.color.text,
  textDecoration: "none",
  fontSize: "14px",
  selectors: { "&:hover": { borderColor: vars.color.accent, color: vars.color.textBright } },
});

export const panel = style({
  display: "grid",
  gap: "16px",
  alignContent: "start",
  padding: "20px",
  border: `1px solid ${vars.color.lineStrong}`,
  background: "rgba(255, 255, 255, 0.03)",
  "@media": {
    // 760~1080px에서는 소장 상자가 두 칸을 가로질러 한 줄을 차지하고(1 / -1: 첫 줄부터 마지막 줄까지), 1080px 이상에서는 오른쪽 칸에 붙어 스크롤을 따라옵니다.
    "(min-width: 760px)": { gridColumn: "1 / -1" },
    "(min-width: 1080px)": {
      gridColumn: "auto",
      position: "sticky",
      top: "24px",
      alignSelf: "start",
    },
  },
});

export const panelTitle = style({
  margin: 0,
  fontSize: "15px",
  fontWeight: 700,
  color: vars.color.textBright,
});

export const shelfNote = style({
  margin: 0,
  padding: "12px 14px",
  borderLeft: `2px solid ${vars.color.ok}`,
  background: "rgba(159, 240, 196, 0.06)",
  fontSize: "14px",
  lineHeight: 1.6,
});

export const section = style({ marginTop: "56px" });

export const h2 = style({
  margin: "0 0 16px",
  fontSize: "13px",
  fontWeight: 500,
  letterSpacing: "0.32em",
  textTransform: "uppercase",
});

// 출처에서 받은 글의 줄바꿈을 그대로 보이고(pre-line), 한 줄을 72글자 안으로 둬 읽기 쉽게 합니다.
export const prose = style({
  margin: 0,
  maxWidth: "72ch",
  whiteSpace: "pre-line",
  lineHeight: 1.8,
  fontSize: "15px",
});

// 좁은 화면에서 표가 넘치면 표만 가로로 스크롤합니다(페이지 전체가 밀리지 않게).
export const tableWrap = style({ overflowX: "auto" });

export const table = style({
  width: "100%",
  borderCollapse: "collapse",
  fontSize: "15px",
  minWidth: "560px",
});

export const th = style({
  textAlign: "left",
  padding: "10px 12px",
  borderBottom: `1px solid ${vars.color.lineStrong}`,
  fontWeight: 500,
  fontSize: "12px",
  letterSpacing: "0.16em",
  color: vars.color.textDim,
});

export const td = style({ padding: "12px", borderBottom: `1px solid ${vars.color.line}` });

export const related = style({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "grid",
  // auto-fill + minmax: 칸 너비를 140px 이상으로 두고 화면에 들어가는 만큼 칸 수를 자동으로 정합니다.
  gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
  gap: "24px",
});

export const relatedLink = style({
  display: "grid",
  gap: "8px",
  color: vars.color.text,
  textDecoration: "none",
  fontSize: "14px",
});

export const source = style({ marginTop: "40px", fontSize: "13px", color: vars.color.textDim });

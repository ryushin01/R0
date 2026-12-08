// [파일 설명] 검색 결과 한 줄(BookRow)의 스타일: 표지·서지·대출 가능 배지
import { vars } from "@r0/ui/theme";
// globalStyle: 클래스 하나로 표현하기 어려운 자식 선택자(예: "span + span")를 지정할 때 씁니다.
import { globalStyle, style } from "@vanilla-extract/css";

export const row = style({
  display: "grid",
  // 좁은 화면은 표지(84px) + 정보 두 칸, 720px 이상은 표지·정보·배지 세 칸
  gridTemplateColumns: "84px 1fr",
  gap: "20px",
  padding: "20px 0",
  borderBottom: `1px solid ${vars.color.line}`,
  "@media": { "(min-width: 720px)": { gridTemplateColumns: "112px 1fr auto" } },
});

export const title = style({
  margin: 0,
  fontSize: "19px",
  fontWeight: 700,
  lineHeight: 1.35,
  letterSpacing: "0.01em",
});

export const titleLink = style({
  color: vars.color.textBright,
  textDecoration: "none",
  textShadow: vars.shadow.soft,
  selectors: {
    "&:hover": { textDecoration: "underline", textUnderlineOffset: "0.25em" },
    // 줄 전체를 누를 수 있게 합니다. 제목 링크의 ::after를 카드 전체(position: relative인 card)로 펼치므로, 링크는 하나라 Tab도 한 번만 멈춥니다.
    "&::after": { content: '""', position: "absolute", inset: 0 },
  },
});

export const card = style({ position: "relative" });

export const meta = style({
  display: "flex",
  flexWrap: "wrap",
  gap: "4px 0",
  margin: "8px 0 0",
  color: vars.color.textDim,
  fontSize: "14px",
});

// 저자·출판사·연도 사이에 가는 세로 줄을 긋습니다(두 번째 항목부터 왼쪽 테두리).
globalStyle(`${meta} > span + span`, {
  marginLeft: "10px",
  paddingLeft: "10px",
  borderLeft: `1px solid ${vars.color.lineStrong}`,
});

export const metaAuthor = style({ color: vars.color.text, fontWeight: 700 });

export const side = style({
  // 좁은 화면에서는 정보 아래(2열)에, 넓은 화면에서는 오른쪽 3열에 배지를 둡니다.
  gridColumn: "2",
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  alignItems: "flex-start",
  "@media": {
    "(min-width: 720px)": { gridColumn: "3", alignItems: "flex-end", textAlign: "right" },
  },
});

export const badge = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  fontSize: "13px",
  letterSpacing: "0.08em",
  whiteSpace: "nowrap",
  selectors: {
    // 배지 앞의 빛나는 점. 글자색을 따라가므로 상태 색(ok·busy·none)만 바꾸면 점 색도 바뀝니다.
    "&::before": {
      content: '""',
      width: "8px",
      height: "8px",
      background: "currentColor",
      boxShadow: "0 0 6px currentColor",
    },
  },
});

// 대출 가능(초록)·모두 대출 중(주황)·복본 없음(흐림)
export const ok = style({ color: vars.color.ok });
export const busy = style({ color: vars.color.warn });
export const none = style({ color: vars.color.textDim });

export const kdcTag = style({
  fontSize: "11px",
  letterSpacing: "0.28em",
  color: vars.color.text,
  opacity: 0.85,
});

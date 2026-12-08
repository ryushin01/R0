// [파일 설명] 모든 페이지를 감싸는 틀(SiteFrame)의 스타일: 머리글·본문·바닥글
import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const shell = style({
  position: "relative",
  // 별 배경(z-index 0)보다 위에 내용을 올립니다.
  zIndex: 1,
  minHeight: "100vh",
  // 세로 flex로 본문(main)이 남는 높이를 채워, 내용이 짧아도 바닥글이 화면 아래에 붙습니다.
  display: "flex",
  flexDirection: "column",
});

export const header = style({
  // 머리글을 화면 위에 고정. 아래로 갈수록 투명해지는 배경으로 별 배경이 비쳐 보입니다.
  position: "sticky",
  top: 0,
  zIndex: 10,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  padding: "16px clamp(16px, 2vw, 26px)",
  background: "linear-gradient(rgba(5,8,11,0.92), rgba(5,8,11,0.55) 70%, transparent)",
});

export const brand = style({
  display: "inline-flex",
  alignItems: "center",
  gap: "12px",
  textDecoration: "none",
  color: vars.color.text,
  // 로고 둘레의 은은한 빛(drop-shadow는 그림 모양을 따라 그림자를 그립니다)
  filter: "drop-shadow(0 0 6px rgba(46,160,210,0.45))",
});

export const brandText = style({
  fontFamily: vars.font.display,
  fontSize: "13px",
  letterSpacing: "0.42em",
  textTransform: "uppercase",
  // 좁은 화면에서는 로고 옆 글자를 숨겨 메뉴 자리를 확보합니다.
  "@media": { "(max-width: 560px)": { display: "none" } },
});

export const nav = style({ display: "flex", alignItems: "center", gap: "clamp(4px, 1.2vw, 18px)" });

export const navLink = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: vars.size.tap,
  padding: "0 8px",
  color: vars.color.text,
  fontSize: "14px",
  letterSpacing: "0.2em",
  textDecoration: "none",
  opacity: 0.75,
  selectors: {
    "&:hover": { opacity: 1 },
    // 지금 페이지 메뉴(aria-current="page")에 밑줄
    "&[aria-current='page']": {
      opacity: 1,
      textDecoration: "underline 1px",
      textUnderlineOffset: "0.45em",
    },
  },
});

// flex: 1로 남는 높이를 모두 차지합니다.
export const main = style({ flex: 1, position: "relative" });

export const footer = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "8px 24px",
  padding: "20px clamp(16px, 2vw, 26px)",
  // 바닥글 글자 대비 4.5:1 이상이 되는 밝기
  color: "rgba(233,230,226,0.78)",
  fontSize: "12px",
  letterSpacing: "0.12em",
  textTransform: "uppercase",
});

export const footerLinks = style({ display: "flex", gap: "20px", flexWrap: "wrap" });

export const footerLink = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "32px",
  color: "inherit",
  textDecoration: "underline 1px",
  textUnderlineOffset: "0.35em",
  selectors: { "&:hover": { color: vars.color.textBright } },
});

// [파일 설명] 사서 화면 틀(AdminLayout)의 스타일: 왼쪽 메뉴(사이드바)와 폭 조절 손잡이, 좁은 화면의 서랍 메뉴, 머리글, 본문
import { vars } from "@r0/ui/theme";
import { globalStyle, style } from "@vanilla-extract/css";

export const shell = style({
  position: "relative",
  // 별 배경보다 위에 올립니다.
  zIndex: 1,
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
});
export const layout = style({ flex: 1, background: "transparent" });
export const sider = style({
  position: "relative",
  borderRight: `1px solid ${vars.color.line}`,
  minHeight: "100%",
});
// 좁은 화면에서 펼친 메뉴: 본문을 밀지 않고 왼쪽 위에 겹치는 서랍
export const drawer = style({
  selectors: {
    // sider와 drawer 클래스가 함께 붙은 요소에만 적용(선택자 우선순위를 높여 antd 기본 위치를 덮어씀)
    [`${sider}&`]: {
      position: "fixed",
      insetBlock: 0,
      insetInlineStart: 0,
      zIndex: 20,
      // 서랍 오른쪽에 48px를 남겨 뒤 배경을 눌러 닫을 수 있게 합니다.
      maxWidth: "calc(100vw - 48px)",
      overflowY: "auto",
      boxShadow: "8px 0 32px rgba(0,0,0,0.6)",
    },
  },
});
// display: contents: 자기 상자는 없애고 자식만 남겨, 감싸는 요소가 배치에 영향을 주지 않게 합니다.
export const passthrough = style({ display: "contents" });
// 서랍 뒤의 어두운 막(누르면 서랍을 닫음). 서랍(20)보다 한 층 아래(19)
export const backdrop = style({
  position: "fixed",
  inset: 0,
  zIndex: 19,
  background: "rgba(2,4,6,0.6)",
});
export const drawerClose = style({ margin: "16px 20px 0" });
// 머리글 왼쪽 끝의 메뉴 열기 단추(좁은 화면에서만). marginInlineEnd: auto로 나머지를 오른쪽으로 밉니다.
export const menuToggle = style({ marginInlineEnd: "auto", minHeight: "44px" });
// 사이드바 오른쪽 경계에 걸친 폭 조절 손잡이(맞힘 영역 24px의 가운데가 경계선이 되도록 -13px)
export const resize = style({
  selectors: {
    [`${sider} &`]: {
      position: "absolute",
      top: 0,
      bottom: 0,
      right: "-13px",
      zIndex: 2,
    },
  },
});
export const brand = style({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "20px 20px 24px",
  color: vars.color.text,
  textDecoration: "none",
  filter: "drop-shadow(0 0 6px rgba(46,160,210,0.45))",
});
export const brandText = style({
  fontFamily: vars.font.display,
  fontSize: "11px",
  letterSpacing: "0.36em",
  textTransform: "uppercase",
  lineHeight: 1.6,
});
export const siderFoot = style({
  display: "grid",
  gap: "6px",
  padding: "24px",
  fontSize: "13px",
});
// 사이드바 아래 다른 화면 링크들(눌림 영역 32px)
globalStyle(`${siderFoot} a`, {
  color: vars.color.textDim,
  minHeight: "32px",
  display: "inline-flex",
  alignItems: "center",
});
export const inner = style({ background: "transparent" });
export const header = style({
  display: "flex",
  justifyContent: "flex-end",
  alignItems: "center",
  gap: "16px",
  paddingInline: "24px",
  borderBottom: `1px solid ${vars.color.line}`,
  // 머리글 뒤 내용을 흐리게 비춥니다(유리 느낌).
  backdropFilter: "blur(6px)",
});
export const who = style({ color: vars.color.textDim, fontSize: "14px", letterSpacing: "0.06em" });
// 본문 바로가기로 초점을 받는 영역이라 외곽선을 지웁니다(초점은 본문 전체에 가므로 테두리가 필요 없음).
export const content = style({ padding: "28px clamp(16px, 3vw, 40px) 64px", outline: "none" });

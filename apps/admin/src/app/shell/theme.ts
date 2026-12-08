// [파일 설명] antd 다크 테마를 R0 색(검은 우주·얼음빛 글자·HUD 모서리)에 맞춘 설정. 글자 대비는 4.5:1 이상으로 골랐습니다.
// ThemeConfig: antd 테마 설정의 타입
import type { ThemeConfig } from "antd";
import { theme } from "antd";

export const antdTheme: ThemeConfig = {
  // antd 기본 다크 계산을 쓰고, 아래 토큰으로 색만 덮어씁니다.
  algorithm: theme.darkAlgorithm,
  token: {
    // 주요 색(버튼·선택 등): 얼음빛 하늘색
    colorPrimary: "#7fdcf0",
    // 주요 색 버튼 위의 글자는 어두운 색으로(밝은 버튼 위 흰 글자는 대비가 모자람)
    colorTextLightSolid: "#05080b",
    colorInfo: "#7fdcf0",
    colorSuccess: "#9ff0c4",
    colorWarning: "#ffd88a",
    colorError: "#ffb4a8",
    colorLink: "#9fe6f5",
    colorBgBase: "#05080b",
    colorBgContainer: "#0b0f14",
    colorBgElevated: "#111820",
    colorBorder: "rgba(233, 230, 226, 0.22)",
    colorBorderSecondary: "rgba(233, 230, 226, 0.12)",
    colorText: "#dff8ff",
    colorTextSecondary: "rgba(235, 220, 215, 0.82)",
    colorTextTertiary: "rgba(235, 220, 215, 0.72)",
    colorTextPlaceholder: "rgba(198, 245, 255, 0.6)",
    // 모서리를 각지게(HUD 느낌)
    borderRadius: 0,
    // 글꼴은 공통 CSS 변수(@r0/ui 글꼴 파일이 정함)를 따릅니다.
    fontFamily: "var(--r0-font-body)",
    fontSize: 15,
    // 입력칸·버튼 높이 40px(조작 크기 24px 이상)
    controlHeight: 40,
  },
  components: {
    Layout: { siderBg: "#070a0e", headerBg: "rgba(5,8,11,0.85)", bodyBg: "transparent" },
    Menu: {
      darkItemBg: "#070a0e",
      darkItemColor: "rgba(223, 248, 255, 0.8)",
      darkItemHoverColor: "#effdff",
      darkItemHoverBg: "rgba(127,220,240,0.08)",
      darkItemSelectedBg: "rgba(127,220,240,0.16)",
      darkItemSelectedColor: "#effdff",
    },
    Table: { headerBg: "#0e141b", rowHoverBg: "rgba(127,220,240,0.06)" },
    Card: { colorBgContainer: "rgba(11, 15, 20, 0.85)" },
  },
};

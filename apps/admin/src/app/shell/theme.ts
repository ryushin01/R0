import type { ThemeConfig } from "antd";
import { theme } from "antd";

/** antd 다크 테마를 R0 색(검은 우주·얼음빛 글자·HUD 모서리)에 맞춘다. 대비 4.5:1 이상 */
export const antdTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: "#7fdcf0",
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
    borderRadius: 0,
    fontFamily: '"Exo 2", "Pretendard Variable", Pretendard, system-ui, sans-serif',
    fontSize: 15,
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

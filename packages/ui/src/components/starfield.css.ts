// [파일 설명] 별 배경(Starfield)의 스타일: 고정된 배경 층, 행성 지평선, 주사선
import { keyframes, style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

export const root = style({
  position: "fixed",
  inset: 0,
  zIndex: 0,
  // 배경이 클릭을 가로채지 않게 합니다.
  pointerEvents: "none",
  background: `radial-gradient(120% 80% at 50% 120%, #10161d 0%, ${vars.color.bg} 60%)`,
});

export const canvas = style({ display: "block", width: "100%", height: "100%" });

const rise = keyframes({
  from: { transform: "translate(-50%, 8%)", opacity: 0 },
  to: { transform: "translate(-50%, 0)", opacity: 1 },
});

/** 화면 아래에서 떠오르는 행성의 둥근 테두리(빛 받은 가장자리) */
export const planet = style({
  position: "absolute",
  left: "50%",
  top: "20vh",
  // 화면보다 훨씬 큰 원을 아래에 두어 둥근 지평선처럼 보이게 합니다.
  width: "max(150vw, 1100px)",
  aspectRatio: "1",
  borderRadius: "50%",
  transform: "translate(-50%, 0)",
  // 원 안은 검게, 가장자리만 살짝 밝게(closest-side: 원 크기에 맞춘 방사형 그라데이션)
  background: "radial-gradient(closest-side, #020304 96%, #0c1218 99%, transparent 100%)",
  boxShadow: "0 -2px 18px rgba(120, 180, 220, 0.16), inset 0 18px 40px rgba(110, 160, 200, 0.12)",
  // both: 애니메이션 전에는 첫 모습(투명)을, 끝난 뒤에는 마지막 모습을 유지합니다.
  animation: `${rise} 2.4s ${vars.ease.out} both`,
});

/** 아주 옅은 주사선(CRT 느낌) */
export const scanlines = style({
  position: "absolute",
  inset: 0,
  background:
    // 1px 밝은 줄과 2px 빈 줄을 되풀이해 브라운관 주사선을 흉내 냅니다.
    "repeating-linear-gradient(to bottom, rgba(255,255,255,0.025) 0 1px, transparent 1px 3px)",
  mixBlendMode: "screen",
});

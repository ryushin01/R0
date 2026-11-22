import { keyframes, style } from "@vanilla-extract/css";

import { vars } from "../theme.css.ts";

export const root = style({
  position: "fixed",
  inset: 0,
  zIndex: 0,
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
  width: "max(150vw, 1100px)",
  aspectRatio: "1",
  borderRadius: "50%",
  transform: "translate(-50%, 0)",
  background: "radial-gradient(closest-side, #020304 96%, #0c1218 99%, transparent 100%)",
  boxShadow: "0 -2px 18px rgba(120, 180, 220, 0.16), inset 0 18px 40px rgba(110, 160, 200, 0.12)",
  animation: `${rise} 2.4s ${vars.ease.out} both`,
});

/** 아주 옅은 주사선(CRT 느낌) */
export const scanlines = style({
  position: "absolute",
  inset: 0,
  background:
    "repeating-linear-gradient(to bottom, rgba(255,255,255,0.025) 0 1px, transparent 1px 3px)",
  mixBlendMode: "screen",
});

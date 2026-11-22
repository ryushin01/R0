import { vars } from "@r0/ui/theme";
import { style } from "@vanilla-extract/css";

export const page = style({ scrollSnapType: "y proximity" });

export const opening = style({
  minHeight: "calc(100svh - 84px)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "2.2em",
  padding: "48px 16px 120px",
  textAlign: "center",
  scrollSnapAlign: "start",
});

export const title = style({
  margin: 0,
  color: vars.color.text,
  fontFamily: vars.font.display,
  fontWeight: 400,
  fontSize: "clamp(22px, 3.85vw, 48px)",
  letterSpacing: "0.42em",
  textIndent: "0.42em",
  lineHeight: 1.5,
  textTransform: "uppercase",
});

export const subtitle = style({
  margin: 0,
  color: "#fff",
  opacity: 0.8,
  fontFamily: vars.font.display,
  fontSize: "clamp(16px, 2.2vw, 24px)",
  letterSpacing: "0.08em",
  lineHeight: 1.45,
  textShadow: vars.shadow.log,
});

export const status = style({
  margin: 0,
  color: "rgba(198, 245, 255, 0.75)",
  fontSize: "11px",
  letterSpacing: "0.4em",
  textIndent: "0.4em",
  textTransform: "uppercase",
  textShadow: vars.shadow.log,
});

export const cue = style({
  position: "fixed",
  left: "50%",
  bottom: "10px",
  transform: "translateX(-50%)",
  zIndex: 5,
});

/** 제목의 숫자 0을 영문 O와 구별되게(본문 글꼴의 좁은 0) */
export const zero = style({ fontFamily: vars.font.body, fontWeight: 500 });

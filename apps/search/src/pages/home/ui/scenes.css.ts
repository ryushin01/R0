import { vars } from "@r0/ui/theme";
import { createVar, style, styleVariants } from "@vanilla-extract/css";

export const tiltX = createVar();
export const tiltY = createVar();

export const scene = style({
  vars: { [tiltX]: "0deg", [tiltY]: "0deg" },
  minHeight: "100svh",
  display: "flex",
  alignItems: "center",
  padding: "96px clamp(20px, 6vw, 96px)",
  perspective: "1200px",
  scrollSnapAlign: "start",
  // 기울인 패널·홀로그램 빛이 좁은 화면에서 가로 스크롤을 만들지 않게 자른다(스크롤 상자는 만들지 않음).
  overflowX: "clip",
});

export const align = styleVariants({
  left: { justifyContent: "flex-start" },
  center: { justifyContent: "center" },
  right: { justifyContent: "flex-end" },
});

export const panel = style({
  width: "min(560px, 100%)",
  transform: `rotateX(${tiltX}) rotateY(${tiltY})`,
  transformStyle: "preserve-3d",
  opacity: 0,
  translate: "0 24px",
  transition: `opacity 1.1s ${vars.ease.out}, translate 1.1s ${vars.ease.out}`,
  selectors: {
    "&[data-shown='true']": { opacity: 1, translate: "0 0" },
  },
  "@media": {
    "(prefers-reduced-motion: reduce)": { opacity: 1, translate: "0 0", transform: "none" },
    "(max-width: 640px)": { transform: "none" },
  },
});

export const holo = style({
  position: "relative",
  selectors: {
    "&::before": {
      content: '""',
      position: "absolute",
      inset: "-18% -12%",
      zIndex: -1,
      background: `radial-gradient(closest-side, rgba(46,160,210,0.22), rgba(46,160,210,0.08) 60%, transparent)`,
      filter: "blur(12px)",
      pointerEvents: "none",
    },
  },
});

export const books = style({
  listStyle: "none",
  margin: "1.1em 0 0",
  padding: 0,
  display: "grid",
  gap: "0.35em",
});

export const bookLink = style({
  color: vars.color.textBright,
  textDecoration: "none",
  selectors: {
    "&:hover, &:focus-visible": { textDecoration: "underline", textUnderlineOffset: "0.25em" },
  },
});

export const bookMeta = style({ color: vars.color.textDim, fontSize: "0.75em" });

export const more = style({ marginTop: "1.4em" });

export const stats = style({ margin: 0, color: vars.color.text });

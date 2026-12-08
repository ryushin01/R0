// [파일 설명] 첫 화면 아래 장면(ShelfScenes)들의 스타일: 화면에 들어오면 떠오르는 패널, 마우스를 따라 살짝 기우는 3D, 홀로그램 빛
import { vars } from "@r0/ui/theme";
// createVar: 자바스크립트가 바꿀 수 있는 CSS 변수를 만듭니다. 마우스 위치로 기울기만 바꾸고 나머지는 CSS가 처리합니다.
import { createVar, style, styleVariants } from "@vanilla-extract/css";

export const tiltX = createVar();
export const tiltY = createVar();

export const scene = style({
  vars: { [tiltX]: "0deg", [tiltY]: "0deg" },
  minHeight: "100svh",
  display: "flex",
  alignItems: "center",
  padding: "96px clamp(20px, 6vw, 96px)",
  // perspective: 자식의 3D 회전에 원근감을 줍니다(값이 작을수록 강함).
  perspective: "1200px",
  scrollSnapAlign: "start",
  // 기울인 패널·홀로그램 빛이 좁은 화면에서 가로 스크롤을 만들지 않게 자릅니다. clip은 hidden과 달리 스크롤 상자를 만들지 않아 sticky 등이 그대로 동작합니다.
  overflowX: "clip",
});

export const align = styleVariants({
  left: { justifyContent: "flex-start" },
  center: { justifyContent: "center" },
  right: { justifyContent: "flex-end" },
});

export const panel = style({
  width: "min(560px, 100%)",
  // 마우스를 따라 바뀌는 변수로 패널을 기울입니다.
  transform: `rotateX(${tiltX}) rotateY(${tiltY})`,
  transformStyle: "preserve-3d",
  // 처음에는 투명하고 24px 아래에 있다가, 화면에 들어오면(data-shown="true") 제자리로 떠오릅니다.
  opacity: 0,
  translate: "0 24px",
  transition: `opacity 1.1s ${vars.ease.out}, translate 1.1s ${vars.ease.out}`,
  selectors: {
    "&[data-shown='true']": { opacity: 1, translate: "0 0" },
  },
  "@media": {
    // "동작 줄이기"를 켠 사용자에게는 움직임 없이 바로 보입니다. 좁은 화면에서는 기울이지 않습니다.
    "(prefers-reduced-motion: reduce)": { opacity: 1, translate: "0 0", transform: "none" },
    "(max-width: 640px)": { transform: "none" },
  },
});

export const holo = style({
  position: "relative",
  selectors: {
    // ::before로 패널 뒤에 흐린 빛 번짐을 깝니다. pointerEvents: none으로 클릭을 가로채지 않습니다.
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

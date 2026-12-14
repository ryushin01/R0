// [파일 설명] 청구기호 쪽지의 인쇄용 스타일. html에 data-print="slip"이 붙은 동안의 인쇄에서만 쪽지를 뺀 모든 것을 숨깁니다.
import { globalStyle, style } from "@vanilla-extract/css";

// 화면에서는 보이지 않습니다. 인쇄 규칙이 아래에서 다시 보이게 합니다.
export const slip = style({ display: "none" });

export const slipLabel = style({ margin: 0, fontSize: "10pt" });
export const slipCall = style({ margin: "6pt 0 2pt", fontSize: "26pt", fontWeight: 700 });
export const slipLocation = style({ margin: "0 0 10pt", fontSize: "14pt", fontWeight: 700 });
export const slipTitle = style({ margin: 0, fontSize: "12pt" });
export const slipAuthor = style({ margin: "2pt 0 0", fontSize: "10pt" });

const printing = 'html[data-print="slip"]';

// visibility는 자식이 다시 켤 수 있어(display: none은 못 함) 쪽지만 골라 보이게 할 수 있습니다.
globalStyle(`${printing} body *`, { "@media": { print: { visibility: "hidden" } } });
globalStyle(`${printing} ${slip}, ${printing} ${slip} *`, {
  "@media": { print: { visibility: "visible" } },
});
// 쪽지를 종이 왼쪽 위에 흰 바탕·검은 글자로 둡니다(화면의 어두운 배경은 인쇄하지 않음).
globalStyle(`${printing} ${slip}`, {
  "@media": {
    print: {
      display: "block",
      position: "fixed",
      top: 0,
      left: 0,
      width: "80mm",
      padding: "6mm",
      border: "1pt solid #000",
      background: "#fff",
      color: "#000",
    },
  },
});
globalStyle(`${printing}, ${printing} body`, {
  "@media": { print: { background: "#fff" } },
});

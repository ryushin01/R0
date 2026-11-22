// OG 이미지(1200×630) 만들기: 별 바탕 + 로고 + "R0 — Read Zero" + 한 줄 소개를 HTML로 그려 찍는다.
// 실행: pnpm --filter @r0/ui og (Playwright Chromium 필요)
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, "../../..");
const font = async (pkg) => (await readFile(require.resolve(pkg))).toString("base64");
const logo = (await readFile(path.join(here, "../brand/logo-mark.png"))).toString("base64");
const exo = await font("@fontsource/exo-2/files/exo-2-latin-500-normal.woff2");
const cabin = await font("@fontsource/cabin/files/cabin-latin-400-normal.woff2");
const pretendard = await readFile(
  require.resolve("pretendard/dist/web/variable/woff2/PretendardVariable.woff2"),
);

const pages = [
  {
    out: "apps/search/public/og.png",
    line: "도서관 내부 검색 · 분류·연도·대출 가능 여부로 장서를 찾고 예약합니다",
  },
  {
    out: "apps/admin/public/og.png",
    line: "사서 콘솔 · 대출·반납, 예약, 장서, 이용자, 실시간 대화를 관리합니다",
  },
  { out: "apps/mobile/web/og.png", line: "이용자 앱 · 소식, 검색, 내 서재, 사서와의 대화" },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const p of pages) {
  const stars = Array.from({ length: 220 }, (_, i) => {
    const x = (i * 197) % 1200;
    const y = (i * 89 + (i % 7) * 31) % 630;
    const o = ((i * 37) % 70) / 100 + 0.2;
    return `<i style="left:${x}px;top:${y}px;opacity:${o.toFixed(2)}"></i>`;
  }).join("");
  await page.setContent(`<!doctype html><html lang="ko"><head><style>
@font-face{font-family:"Exo 2";src:url(data:font/woff2;base64,${exo})}
@font-face{font-family:Cabin;src:url(data:font/woff2;base64,${cabin})}
@font-face{font-family:Pretendard;src:url(data:font/woff2;base64,${pretendard.toString("base64")})}
html,body{margin:0;width:1200px;height:630px;background:#05080b;overflow:hidden}
i{position:absolute;width:2px;height:2px;border-radius:50%;background:#c6f5ff}
.planet{position:absolute;left:50%;top:330px;width:1900px;height:1900px;margin-left:-950px;border-radius:50%;
background:radial-gradient(closest-side,#020304 96%,#0c1218 99%,transparent 100%);box-shadow:0 -2px 22px rgba(120,180,220,.22)}
main{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;color:#c6f5ff;text-align:center}
img{width:170px;height:170px;filter:drop-shadow(0 0 14px rgba(46,160,210,.6))}
h1{margin:0;font:400 64px Cabin;letter-spacing:.38em;text-indent:.38em;text-transform:uppercase;
text-shadow:-1.5px 0 rgba(255,60,60,.55),1.5px 0 rgba(60,140,255,.6),0 0 .3em rgba(160,240,255,.5)}
p{margin:0;font:500 26px "Exo 2",Pretendard;color:#effdff;letter-spacing:.04em;text-shadow:0 0 .4em rgba(60,180,255,.4)}
.tag{font:500 15px "Exo 2";letter-spacing:.42em;color:rgba(198,245,255,.75);text-transform:uppercase}
</style></head><body>${stars}<div class="planet"></div><main>
<img src="data:image/png;base64,${logo}" alt=""><h1>R0 — Read Zero</h1><p>${p.line}</p><span class="tag">■ Library Collection Service</span>
</main></body></html>`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(root, p.out) });
}
await browser.close();
console.info("OG 이미지를 만들었습니다.");

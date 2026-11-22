// 도서 스냅숏의 표지 주소 채우기: 스냅숏 ISBN을 YES24 Open API로 조회해 표지 주소를 src/snapshot/covers.json에 쓴다.
// 표지 그림 파일은 저장소에 넣지 않고 YES24 이미지 주소만 적는다(화면에 "표지: YES24"와 상품 링크를 함께 보임).
// ISBN으로 찾지 못한 책은 같은 제목·저자의 다른 판 표지를 쓰고 출처에 "(다른 판)"을 적는다.
// 실행: YES24_API_KEY=… pnpm snapshot:covers (네트워크 필요, 요청 사이 0.2초 쉼)
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import * as z from "zod/mini";

const snapshotBooks = z
  .array(z.object({ isbn13: z.string(), title: z.string(), author: z.string() }))
  .parse(
    JSON.parse(
      await readFile(path.join(import.meta.dirname, "../src/snapshot/books.json"), "utf8"),
    ),
  );

const apiKey = process.env["YES24_API_KEY"];
if (!apiKey) throw new Error("YES24_API_KEY 환경 변수가 필요합니다.");
const key: string = apiKey;

const coverField = z.object({ cover: z._default(z.string(), "") });
const detailResponse = z.object({
  data: z.object({ items: z._default(z.array(coverField), []) }),
});
const listItem = z.object({
  title: z._default(z.string(), ""),
  author: z._default(z.string(), ""),
  cover: z._default(z.string(), ""),
});
const listResponse = z.object({ data: z.object({ items: z._default(z.array(listItem), []) }) });

async function call(endpoint: string, params: Record<string, string>): Promise<unknown> {
  const url = new URL(`https://apis.yes24.com/v1/goods/${endpoint}`);
  url.search = new URLSearchParams(params).toString();
  const res = await fetch(url, { headers: { "X-Api-Key": key } });
  await new Promise((r) => setTimeout(r, 200));
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`YES24 ${endpoint} ${res.status}`);
  return res.json();
}

const compact = (s: string) => s.replace(/[\s·.,:;'"「」『』()[\]-]/g, "").toLowerCase();

const out: Record<string, { coverUrl: string; coverCredit: string }> = {};
const swapped: string[] = [];
const missing: string[] = [];
for (const b of snapshotBooks) {
  const detail = await call("itemDetail", { searchType: "ISBN13", query: b.isbn13 });
  const cover = detail ? detailResponse.parse(detail).data.items[0]?.cover : undefined;
  if (cover?.startsWith("https://")) {
    out[b.isbn13] = { coverUrl: cover, coverCredit: "표지: YES24" };
    continue;
  }
  const list = await call("itemList", {
    query: `${b.title} ${b.author}`,
    category: "BOOK",
    sort: "RELATION",
    pageSize: "10",
  });
  const hit = list
    ? listResponse
        .parse(list)
        .data.items.find(
          (i) =>
            compact(i.title).startsWith(compact(b.title)) &&
            compact(i.author).includes(compact(b.author)) &&
            i.cover.startsWith("https://"),
        )
    : undefined;
  if (hit) {
    out[b.isbn13] = { coverUrl: hit.cover, coverCredit: "표지: YES24 (다른 판)" };
    swapped.push(b.title);
  } else {
    missing.push(`${b.title}/${b.author}`);
  }
}

const file = path.join(import.meta.dirname, "../src/snapshot/covers.json");
await writeFile(file, `${JSON.stringify(out, null, 2)}\n`);
console.info(
  `표지 ${Object.keys(out).length}/${snapshotBooks.length}권, 다른 판 ${swapped.length}권`,
);
if (missing.length > 0) console.info("표지 없음:", missing.join(", "));

// YES24 Open API(상품 검색). 키가 있을 때만 서버에서 부르고, 실패하면 core가 스냅숏으로 대신한다.
// 표지는 저장하지 않고 YES24 이미지 주소를 출처 표기·상품 링크와 함께 보여 준다(YES24 이용 조건).
import type { CatalogItem, CatalogSource } from "@r0/core";
import * as z from "zod/mini";

const itemSchema = z.object({
  title: z.string(),
  author: z._default(z.string(), ""),
  publisher: z._default(z.string(), ""),
  isbn13: z._default(z.string(), ""),
  publishDate: z._default(z.string(), ""),
  goodsSortNm: z._default(z.string(), ""),
  pages: z._default(z.nullable(z.number()), null),
  cover: z._default(z.string(), ""),
  link: z._default(z.string(), ""),
});
const responseSchema = z.object({
  success: z.boolean(),
  message: z._default(z.string(), ""),
  errorCode: z._default(z.nullable(z.string()), null),
  data: z._default(z.object({ items: z._default(z.array(itemSchema), []) }), { items: [] }),
});

/** YES24 분류 이름(국내도서-소설/시/희곡)을 KDC 주류와 세부 분류로 옮긴다. */
export function kdcFromYes24(sortName: string): { kdc: string; category: string } {
  const detail = sortName.split("-")[1] ?? "";
  const table: [RegExp, string][] = [
    [/소설|시\/희곡|에세이|고전/, "800"],
    [/인문|철학|심리/, "100"],
    [/종교|역학/, "200"],
    [/사회|정치|경제|경영|자기계발/, "300"],
    [/과학/, "400"],
    [/컴퓨터|모바일|건강|요리|가정|취미|기술/, "500"],
    [/예술|대중문화|만화/, "600"],
    [/외국어|국어/, "700"],
    [/역사|여행/, "900"],
  ];
  const kdc = table.find(([re]) => re.test(detail))?.[1] ?? "000";
  return { kdc, category: detail.replace(/\s/g, "") || "총류" };
}

/** 저자 칸의 '한강 저, 홍길동 역' 같은 역할 표시를 걷어 낸다. */
export function cleanAuthor(author: string): string {
  return author
    .split(",")
    .map((a) =>
      a
        .replace(/\s*\([^)]*\)\s*/g, "")
        .replace(/\s+(저|역|글|그림|지음|옮김|엮음|감수|공저)$/, "")
        .trim(),
    )
    .filter(Boolean)
    .slice(0, 2)
    .join(", ");
}

export function yes24Catalog(
  apiKey: string,
  timeoutMs: number,
  fetcher: typeof fetch = fetch,
): CatalogSource {
  return {
    name: "yes24",
    async search(query) {
      const url = new URL("https://apis.yes24.com/v1/goods/itemList");
      url.search = new URLSearchParams({
        query: query || "도서관",
        category: "BOOK",
        sort: "RELATION",
        page: "1",
        pageSize: "20",
        detail: "Y",
      }).toString();
      const res = await fetcher(url, {
        headers: { "X-Api-Key": apiKey },
        signal: AbortSignal.timeout(timeoutMs),
      });
      // 결과가 없으면 404(SEARCH_001)로 답한다. 장애가 아니므로 빈 목록으로 본다.
      if (res.status === 404) return [];
      if (!res.ok) throw new Error(`YES24 응답 ${res.status}`);
      const body = responseSchema.parse(await res.json());
      if (!body.success) throw new Error(`YES24 오류 ${body.errorCode ?? ""}: ${body.message}`);
      const items: CatalogItem[] = [];
      for (const item of body.data.items) {
        if (!/^97[89]\d{10}$/.test(item.isbn13)) continue;
        const { kdc, category } = kdcFromYes24(item.goodsSortNm);
        const cover = item.cover.replace(/^http:/, "https:");
        items.push({
          isbn13: item.isbn13,
          title: item.title,
          author: cleanAuthor(item.author) || "저자 미상",
          publisher: item.publisher || "출판사 미상",
          pubYear: Number(item.publishDate.slice(0, 4)) || new Date().getFullYear(),
          pages: item.pages && item.pages > 0 ? item.pages : null,
          kdc,
          category,
          coverUrl: cover.startsWith("https://") ? cover : null,
          coverCredit: cover ? "표지: YES24" : null,
          source: "yes24",
          sourceUrl: item.link || null,
        });
      }
      return items;
    },
  };
}

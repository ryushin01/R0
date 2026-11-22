// 알라딘 Open API(ItemSearch). TTBKey가 있을 때만 서버에서 부르고, 실패하면 core가 스냅숏으로 대신한다.
// 표지는 저장하지 않고 알라딘 이미지 주소를 출처 표기와 함께 링크한다.
import type { CatalogItem, CatalogSource } from "@r0/core";
import * as z from "zod/mini";

const itemSchema = z.object({
  title: z.string(),
  author: z._default(z.string(), ""),
  pubDate: z._default(z.string(), ""),
  isbn13: z._default(z.string(), ""),
  publisher: z._default(z.string(), ""),
  cover: z._default(z.string(), ""),
  categoryName: z._default(z.string(), ""),
  link: z._default(z.string(), ""),
});
const responseSchema = z.object({
  item: z._default(z.array(itemSchema), []),
  errorCode: z.optional(z.number()),
  errorMessage: z.optional(z.string()),
});

/** 알라딘 분류 이름(국내도서>소설/시/희곡>한국소설)을 KDC 주류와 세부 분류로 옮긴다. */
export function kdcFromAladin(categoryName: string): { kdc: string; category: string } {
  const parts = categoryName.split(">");
  const top = parts[1] ?? "";
  const detail = parts[2] ?? top;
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
  const kdc = table.find(([re]) => re.test(top))?.[1] ?? "000";
  return { kdc, category: detail.replace(/\s/g, "") || "총류" };
}

/** 저자 칸의 '(지은이), 홍길동 (옮긴이)' 같은 역할 표시를 걷어 낸다. */
export function cleanAuthor(author: string): string {
  return author
    .split(",")
    .map((a) => a.replace(/\s*\([^)]*\)\s*/g, "").trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(", ");
}

export function aladinCatalog(
  ttbKey: string,
  timeoutMs: number,
  fetcher: typeof fetch = fetch,
): CatalogSource {
  return {
    name: "aladin",
    async search(query) {
      const url = new URL("https://www.aladin.co.kr/ttb/api/ItemSearch.aspx");
      url.search = new URLSearchParams({
        ttbkey: ttbKey,
        Query: query || "도서관",
        QueryType: "Keyword",
        SearchTarget: "Book",
        MaxResults: "20",
        start: "1",
        output: "js",
        Version: "20131101",
        Cover: "MidBig",
      }).toString();
      const res = await fetcher(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`알라딘 응답 ${res.status}`);
      const body = responseSchema.parse(await res.json());
      if (body.errorCode)
        throw new Error(`알라딘 오류 ${body.errorCode}: ${body.errorMessage ?? ""}`);
      const items: CatalogItem[] = [];
      for (const item of body.item) {
        if (!/^97[89]\d{10}$/.test(item.isbn13)) continue;
        const { kdc, category } = kdcFromAladin(item.categoryName);
        items.push({
          isbn13: item.isbn13,
          title: item.title,
          author: cleanAuthor(item.author) || "저자 미상",
          publisher: item.publisher || "출판사 미상",
          pubYear: Number(item.pubDate.slice(0, 4)) || new Date().getFullYear(),
          pages: null,
          kdc,
          category,
          coverUrl: item.cover.startsWith("https://")
            ? item.cover
            : item.cover.replace(/^http:/, "https:") || null,
          coverCredit: item.cover ? "표지: 알라딘" : null,
          source: "aladin",
          sourceUrl: item.link || null,
        });
      }
      return items;
    },
  };
}

// YES24 Open API(상품 검색). 키가 있을 때만 서버에서 부르고, 실패하면 core가 스냅숏으로 대신한다.
// 표지는 저장하지 않고 YES24 이미지 주소를 출처 표기·상품 링크와 함께 보여 준다(YES24 이용 조건).
import type { CatalogItem, CatalogSource } from "@r0/core";
import ky from "ky";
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
  contentDetail: z._default(
    z.nullable(
      z.object({
        bookIntroduction: z._default(z.nullable(z.string()), null),
        tableOfContents: z._default(z.nullable(z.string()), null),
      }),
    ),
    null,
  ),
});
const authorSchema = z.object({
  success: z.boolean(),
  data: z._default(
    z.object({
      data: z._default(
        z.nullable(z.object({ details: z._default(z.nullable(z.string()), null) })),
        null,
      ),
    }),
    { data: null },
  ),
});

/** 출처의 글을 화면용으로 다듬는다: 줄바꿈 통일, 태그 제거, 앞뒤 공백·빈 줄 정리, 길이 제한. */
export function cleanText(text: string | null | undefined, max: number): string | null {
  if (!text) return null;
  const out = text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return out ? out.slice(0, max) : null;
}
const responseSchema = z.object({
  success: z.boolean(),
  message: z._default(z.string(), ""),
  errorCode: z._default(z.nullable(z.string()), null),
  data: z._default(z.object({ items: z._default(z.array(itemSchema), []) }), { items: [] }),
});

/**
 * YES24 분류 이름을 KDC 주류와 세부 분류로 옮긴다.
 * 도서: 국내도서-소설/시/희곡 → 800 · 소설/시/희곡. 음반: 음반-가요-발라드-발라드 → 600(예술, 음악) · 가요.
 */
export function kdcFromYes24(sortName: string): { kdc: string; category: string } {
  const parts = sortName.split("-");
  if (parts[0] === "음반") {
    const genre = (parts[1] ?? "").replace(/\s/g, "");
    return { kdc: "600", category: /클래식/.test(genre) ? "클래식" : genre || "음악" };
  }
  const detail = parts[1] ?? "";
  const table: [RegExp, string][] = [
    [/소설|시\/희곡|에세이|고전|판타지|SF|라이트/, "800"],
    [/인문|철학|심리/, "100"],
    [/종교|역학/, "200"],
    [/사회|정치|경제|경영|자기계발|법|교육/, "300"],
    [/과학|수학|천문|생물|물리|화학/, "400"],
    [/컴퓨터|모바일|건강|요리|가정|취미|기술|건축|공학|의학/, "500"],
    [/예술|대중문화|디자인|사진|음악|영화|만화/, "600"],
    [/외국어|국어|사전|어학|영어|일본어|중국어/, "700"],
    [/역사|여행|지리/, "900"],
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
  fetcher: typeof fetch = (...a) => fetch(...a),
): CatalogSource {
  // 모든 요청에 키와 제한 시간을 둔다. 재시도와 HTTP 오류 예외는 끄고 상태 코드를 아래에서 직접 본다.
  const http = ky.create({
    fetch: fetcher,
    headers: { "X-Api-Key": apiKey },
    timeout: timeoutMs,
    retry: 0,
    throwHttpErrors: false,
  });
  return {
    name: "yes24",
    async search(query, kind) {
      const url = new URL("https://apis.yes24.com/v1/goods/itemList");
      url.search = new URLSearchParams({
        query: query || (kind === "music" ? "음반" : "도서관"),
        category: kind === "music" ? "MUSIC" : "BOOK",
        sort: "RELATION",
        page: "1",
        pageSize: "20",
        detail: "Y",
      }).toString();
      const res = await http.get(url);
      // 결과가 없으면 404(SEARCH_001)로 답한다. 장애가 아니므로 빈 목록으로 본다.
      if (res.status === 404) return [];
      if (!res.ok) throw new Error(`YES24 응답 ${res.status}`);
      const body = responseSchema.parse(await res.json());
      if (!body.success) throw new Error(`YES24 오류 ${body.errorCode ?? ""}: ${body.message}`);
      const items: CatalogItem[] = [];
      for (const item of body.data.items) {
        // 도서는 ISBN-13(978·979), 음반은 바코드(EAN-13)가 있는 것만. 묶음 상품은 번호가 없다.
        if (kind === "music" ? !/^\d{13}$/.test(item.isbn13) : !/^97[89]\d{10}$/.test(item.isbn13))
          continue;
        const { kdc, category } = kdcFromYes24(item.goodsSortNm);
        const cover = item.cover.replace(/^http:/, "https:");
        items.push({
          kind,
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
          description: cleanText(item.contentDetail?.bookIntroduction, 5000),
          toc: cleanText(item.contentDetail?.tableOfContents, 5000),
          authorBio: null,
          source: "yes24",
          sourceUrl: item.link || null,
        });
      }
      return items;
    },
    async enrich(isbn13) {
      const url = new URL("https://apis.yes24.com/v1/goods/author");
      url.search = new URLSearchParams({ searchType: "ISBN13", query: isbn13 }).toString();
      const res = await http.get(url);
      // 작가 정보가 없으면 404(AUTHOR_404)다. 장애가 아니므로 비워 둔다.
      if (res.status === 404) return { authorBio: null };
      if (!res.ok) throw new Error(`YES24 응답 ${res.status}`);
      const body = authorSchema.parse(await res.json());
      return { authorBio: body.success ? cleanText(body.data.data?.details, 3000) : null };
    },
  };
}

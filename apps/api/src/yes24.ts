// [파일 설명] YES24 Open API(상품 검색·작가 정보). 서버에 키가 있을 때만 부르고, 실패하면 core가 스냅숏으로 대신합니다.
// 표지는 저장하지 않고 YES24 이미지 주소를 출처 표기·상품 링크와 함께 보여 줍니다(YES24 이용 조건).
import type { CatalogItem, CatalogSource } from "@r0/core";
import ky from "ky";
import * as z from "zod/mini";

// 바깥 API 응답은 믿을 수 없는 외부 입력이라 zod로 모양을 확인합니다. 빠진 칸은 _default로 기본값을 채워 화면 코드가 빈 값 확인을 덜 하게 합니다.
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
// 작가 정보 응답(data.data.details에 소개 글)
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

// 출처의 글을 화면용으로 다듬습니다: 줄바꿈 통일, 태그 제거, 앞뒤 공백·빈 줄 정리, 길이 제한.
export function cleanText(text: string | null | undefined, max: number): string | null {
  if (!text) return null;
  const out = text
    // <br>은 줄바꿈으로 바꾸고, 나머지 HTML 태그는 지웁니다(화면에 태그를 그대로 넣지 않으므로 글자만 남김).
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    // 빈 줄이 셋 이상 이어지면 하나로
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

// YES24 분류 이름을 KDC 주류와 세부 분류로 옮깁니다.
// 도서: 국내도서-소설/시/희곡 → 800 · 소설/시/희곡. 음반: 음반-가요-발라드-발라드 → 600(예술, 음악) · 가요.
export function kdcFromYes24(sortName: string): { kdc: string; category: string } {
  const parts = sortName.split("-");
  if (parts[0] === "음반") {
    const genre = (parts[1] ?? "").replace(/\s/g, "");
    return { kdc: "600", category: /클래식/.test(genre) ? "클래식" : genre || "음악" };
  }
  const detail = parts[1] ?? "";
  // 분류 이름에 들어 있는 낱말로 KDC 주류를 고릅니다. 위에서부터 먼저 맞는 줄을 씁니다.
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
  // 어느 줄에도 맞지 않으면 000(총류)
  const kdc = table.find(([re]) => re.test(detail))?.[1] ?? "000";
  return { kdc, category: detail.replace(/\s/g, "") || "총류" };
}

// 저자 칸의 "한강 저, 홍길동 역" 같은 역할 표시와 괄호 설명을 걷어 내고, 앞의 두 사람만 남깁니다.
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

// YES24를 서지 출처(CatalogSource)로 만듭니다. fetcher는 테스트에서 가짜 응답을 넣을 수 있게 받습니다.
export function yes24Catalog(
  apiKey: string,
  timeoutMs: number,
  fetcher: typeof fetch = (...a) => fetch(...a),
): CatalogSource {
  // 모든 요청에 키와 제한 시간을 둡니다. 재시도와 HTTP 오류 예외는 끄고 상태 코드를 아래에서 직접 봅니다.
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
        // 검색어가 없으면 기본 낱말로 찾아 추천 목록처럼 씁니다.
        query: query || (kind === "music" ? "음반" : "도서관"),
        category: kind === "music" ? "MUSIC" : "BOOK",
        sort: "RELATION",
        page: "1",
        pageSize: "20",
        detail: "Y",
      }).toString();
      const res = await http.get(url);
      // 결과가 없으면 404(SEARCH_001)로 답합니다. 장애가 아니므로 빈 목록으로 봅니다.
      if (res.status === 404) return [];
      if (!res.ok) throw new Error(`YES24 응답 ${res.status}`);
      const body = responseSchema.parse(await res.json());
      if (!body.success) throw new Error(`YES24 오류 ${body.errorCode ?? ""}: ${body.message}`);
      const items: CatalogItem[] = [];
      for (const item of body.data.items) {
        // 도서는 ISBN-13(978·979), 음반은 바코드(EAN-13)가 있는 것만 받습니다. 묶음 상품은 번호가 없습니다.
        if (kind === "music" ? !/^\d{13}$/.test(item.isbn13) : !/^97[89]\d{10}$/.test(item.isbn13))
          continue;
        const { kdc, category } = kdcFromYes24(item.goodsSortNm);
        // http 이미지는 우리 페이지(https)에서 막히므로(혼합 콘텐츠) https로 바꿉니다.
        const cover = item.cover.replace(/^http:/, "https:");
        items.push({
          kind,
          isbn13: item.isbn13,
          title: item.title,
          author: cleanAuthor(item.author) || "저자 미상",
          publisher: item.publisher || "출판사 미상",
          // 출간 연도를 읽지 못하면 올해로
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
    // 책을 들일 때 한 번 더 불러 작가 소개를 붙입니다.
    async enrich(isbn13) {
      const url = new URL("https://apis.yes24.com/v1/goods/author");
      url.search = new URLSearchParams({ searchType: "ISBN13", query: isbn13 }).toString();
      const res = await http.get(url);
      // 작가 정보가 없으면 404(AUTHOR_404)입니다. 장애가 아니므로 비워 둡니다.
      if (res.status === 404) return { authorBio: null };
      if (!res.ok) throw new Error(`YES24 응답 ${res.status}`);
      const body = authorSchema.parse(await res.json());
      return { authorBio: body.success ? cleanText(body.data.data?.details, 3000) : null };
    },
  };
}

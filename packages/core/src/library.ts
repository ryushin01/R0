// 업무 모듈을 한데 묶는다. 서버와 브라우저 데모가 이 함수 하나로 같은 도서관을 만든다.
import type { Kind } from "@r0/domain";
import * as z from "zod/mini";

import { createBooks } from "./books.ts";
import { type CatalogResult, type CatalogSource, snapshotCatalog } from "./catalog.ts";
import { createCirculation } from "./circulation.ts";
import type { Ctx } from "./context.ts";
import { createMessages } from "./messages.ts";
import { createPeople } from "./people.ts";
import { createStats } from "./stats.ts";

export interface LibraryOptions extends Ctx {
  /** 먼저 쓸 도서 정보 출처(YES24). 실패하면 스냅숏으로 대신한다. */
  catalog?: CatalogSource;
}

export function createLibrary(options: LibraryOptions) {
  const books = createBooks(options);
  const circulation = createCirculation(options);
  const people = createPeople(options);
  const messages = createMessages(options);
  const { stats } = createStats(options);
  // 서지 검색의 첫 출처: YES24가 주어지면 YES24, 아니면 스냅숏
  const primary = options.catalog ?? snapshotCatalog;

  // 서지 검색: 첫 출처가 실패하면 스냅숏으로 대신하고, 대신했다는 표시(fallback)를 함께 돌려줍니다.
  async function catalogSearch(query: string, kind: Kind = "book"): Promise<CatalogResult> {
    let source: CatalogSource = primary;
    let fallback = false;
    let items;
    try {
      items = await primary.search(query, kind);
    } catch (error) {
      console.warn("[catalog] 도서 정보 검색 실패, 스냅숏으로 대신합니다.", error);
      source = snapshotCatalog;
      fallback = true;
      items = await snapshotCatalog.search(query, kind);
    }
    // 이미 소장한 책인지 한 번에 확인해 "소장 중" 표시를 붙입니다.
    const owned = await books.ownedIsbns(items.map((i) => i.isbn13));
    return {
      source: source.name,
      fallback,
      items: items.map((i) => ({ ...i, owned: owned.has(i.isbn13) })),
    };
  }

  // looseObject: 적힌 칸만 확인하고 나머지 칸은 그대로 둡니다(입력 전체 검증은 addBook이 함).
  const enrichable = z.looseObject({
    isbn13: z.string(),
    source: z.optional(z.string()),
    authorBio: z.optional(z.nullable(z.string())),
  });

  // 장서 모듈을 펼쳐 복사하고 addBook만 바꿔 끼운 새 객체(나머지 함수는 그대로)
  /** 장서로 들일 때 출처가 있으면 작가 소개를 한 번 더 받아 붙인다(실패해도 들이기는 계속). */
  const booksWithIntro: typeof books = {
    ...books,
    async addBook(input) {
      const probe = enrichable.safeParse(input);
      if (
        probe.success &&
        primary.enrich &&
        probe.data.source === primary.name &&
        !probe.data.authorBio
      ) {
        try {
          const extra = await primary.enrich(probe.data.isbn13);
          return await books.addBook({ ...probe.data, authorBio: extra.authorBio });
        } catch (error) {
          console.warn("[catalog] 작가 소개를 받지 못해 건너뜁니다.", error);
        }
      }
      return books.addBook(input);
    },
  };

  return {
    ctx: options,
    books: booksWithIntro,
    circulation,
    people,
    messages,
    stats,
    catalogSearch,
  };
}

export type Library = ReturnType<typeof createLibrary>;

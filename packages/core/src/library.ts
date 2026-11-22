// 업무 모듈을 한데 묶는다. 서버와 브라우저 데모가 이 함수 하나로 같은 도서관을 만든다.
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
  const primary = options.catalog ?? snapshotCatalog;

  async function catalogSearch(query: string): Promise<CatalogResult> {
    let source: CatalogSource = primary;
    let fallback = false;
    let items;
    try {
      items = await primary.search(query);
    } catch (error) {
      console.warn("[catalog] 도서 정보 검색 실패, 스냅숏으로 대신합니다.", error);
      source = snapshotCatalog;
      fallback = true;
      items = await snapshotCatalog.search(query);
    }
    const owned = await books.ownedIsbns(items.map((i) => i.isbn13));
    return {
      source: source.name,
      fallback,
      items: items.map((i) => ({ ...i, owned: owned.has(i.isbn13) })),
    };
  }

  return { ctx: options, books, circulation, people, messages, stats, catalogSearch };
}

export type Library = ReturnType<typeof createLibrary>;

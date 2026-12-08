// 장서 들이기용 도서 정보 출처. 서버는 YES24 키가 있으면 YES24를, 없거나 닿지 않으면 스냅숏을 쓴다.
import type { Candidate, Kind } from "@r0/domain";
import { snapshotBooks } from "@r0/domain/snapshot";

// 후보에서 "소장 중"(owned)만 뺀 모양. 소장 여부는 도서관 DB를 보고 나중에 붙입니다.
export type CatalogItem = Omit<Candidate, "owned">;

export interface CatalogSource {
  readonly name: "yes24" | "snapshot";
  search(query: string, kind: Kind): Promise<CatalogItem[]>;
  /** 장서로 들일 때 한 번만 더 받는 글(작가 소개 등). 받지 못하면 건너뛴다. */
  enrich?(isbn13: string): Promise<{ authorBio: string | null }>;
}

export interface CatalogResult {
  source: CatalogSource["name"];
  /** YES24에 닿지 못해 스냅숏으로 대신했는지 */
  fallback: boolean;
  items: Candidate[];
}

// 공백·하이픈을 빼고 소문자로(ISBN을 "978-89-…"로 적어도 찾히게)
const compact = (s: string) => s.replace(/[\s-]/g, "").toLowerCase();

/** 저장소에 든 Open Library 스냅숏에서 찾는다(네트워크 없이 동작). */
export const snapshotCatalog: CatalogSource = {
  name: "snapshot",
  async search(query, kind) {
    const q = compact(query);
    const ofKind = snapshotBooks.filter((b) => b.kind === kind);
    const hits = q
      ? ofKind.filter(
          (b) => compact(b.title).includes(q) || compact(b.author).includes(q) || b.isbn13 === q,
        )
      : // 검색어가 없으면 아직 들이지 않은 후보(스냅숏 끝부분)부터 보여 준다.
        [...ofKind].reverse();
    // 최대 30권만 돌려줍니다.
    return hits.slice(0, 30).map((b) => ({
      kind: b.kind,
      isbn13: b.isbn13,
      title: b.title,
      author: b.author,
      publisher: b.publisher,
      pubYear: b.pubYear,
      pages: b.pages,
      kdc: b.kdc,
      category: b.category,
      coverUrl: b.coverUrl,
      coverCredit: b.coverCredit,
      description: null,
      toc: null,
      authorBio: null,
      source: b.source,
      sourceUrl: b.sourceUrl,
    }));
  },
};

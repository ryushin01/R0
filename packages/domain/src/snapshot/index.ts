// Open Library(CC0)에서 가져온 실제 도서 서지 정보 스냅숏. 표지·소개 글은 넣지 않는다.
// 알라딘 TTBKey가 없거나 알라딘에 닿지 않을 때 검색·장서 들이기가 이 데이터로 동작한다.
import * as z from "zod/mini";

import raw from "./books.json" with { type: "json" };

export const snapshotBookSchema = z.object({
  title: z.string(),
  author: z.string(),
  kdc: z.string(),
  category: z.string(),
  isbn13: z.string(),
  publisher: z.string(),
  pubYear: z.number(),
  pages: z.nullable(z.number()),
  sourceUrl: z.string(),
  source: z.literal("openlibrary"),
});
export type SnapshotBook = z.infer<typeof snapshotBookSchema>;

export const snapshotBooks: SnapshotBook[] = z.array(snapshotBookSchema).parse(raw);

/** 장서로 들이지 않고 '들일 후보'로 남겨 둘 권수(장서 들이기 화면 시연용) */
export const CANDIDATE_COUNT = 14;

export const holdingBooks = snapshotBooks.slice(0, snapshotBooks.length - CANDIDATE_COUNT);
export const candidateBooks = snapshotBooks.slice(snapshotBooks.length - CANDIDATE_COUNT);

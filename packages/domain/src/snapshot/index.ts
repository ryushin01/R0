// Open Library(CC0)에서 가져온 실제 도서 서지 정보 스냅숏. 소개 글은 넣지 않고, 표지는 YES24 이미지 주소만 covers.json에 둔다.
// YES24 키가 없거나 YES24에 닿지 않을 때 검색·장서 들이기가 이 데이터로 동작한다.
import * as z from "zod/mini";

import raw from "./books.json" with { type: "json" };
import rawCovers from "./covers.json" with { type: "json" };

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
export type SnapshotBook = z.infer<typeof snapshotBookSchema> & {
  coverUrl: string | null;
  coverCredit: string | null;
};

// 표지 주소(YES24 이미지)는 `pnpm snapshot:covers`가 covers.json에 따로 적는다. 책 목록을 다시 만들어도 남는다.
const coversSchema = z.record(
  z.string(),
  z.object({ coverUrl: z.string().check(z.startsWith("https://")), coverCredit: z.string() }),
);
const covers = coversSchema.parse(rawCovers);

export const snapshotBooks: SnapshotBook[] = z
  .array(snapshotBookSchema)
  .parse(raw)
  .map((b) => ({
    ...b,
    coverUrl: covers[b.isbn13]?.coverUrl ?? null,
    coverCredit: covers[b.isbn13]?.coverCredit ?? null,
  }));

/** 장서로 들이지 않고 '들일 후보'로 남겨 둘 권수(장서 들이기 화면 시연용) */
export const CANDIDATE_COUNT = 14;

export const holdingBooks = snapshotBooks.slice(0, snapshotBooks.length - CANDIDATE_COUNT);
export const candidateBooks = snapshotBooks.slice(snapshotBooks.length - CANDIDATE_COUNT);

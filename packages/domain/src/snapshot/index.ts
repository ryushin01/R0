// Open Library(CC0)에서 가져온 실제 도서 서지 정보 스냅숏과, 분류를 넓히려고 YES24에서 고른 도서·음반. 소개 글은 넣지 않고, 표지는 YES24 이미지 주소만 covers.json에 둔다.
// YES24 키가 없거나 YES24에 닿지 않을 때 검색·장서 들이기가 이 데이터로 동작한다.
import * as z from "zod/mini";

import raw from "./books.json" with { type: "json" };
import rawCovers from "./covers.json" with { type: "json" };
import rawYes24 from "./yes24-books.json" with { type: "json" };

const openLibrarySchema = z.object({
  title: z.string(),
  author: z.string(),
  kdc: z.string(),
  category: z.string(),
  isbn13: z.string(),
  publisher: z.string(),
  pubYear: z.number(),
  pages: z.nullable(z.number()),
  sourceUrl: z.string(),
});

// 분류를 넓히려고 YES24에서 고른 도서·음반(`pnpm snapshot:yes24`). 서지와 표지·상품 주소만 담는다.
const yes24Schema = z.object({
  kind: z.enum(["book", "music"]),
  isbn13: z.string(),
  title: z.string(),
  author: z.string(),
  publisher: z.string(),
  pubYear: z.number(),
  pages: z.nullable(z.number()),
  kdc: z.string(),
  category: z.string(),
  coverUrl: z.string().check(z.startsWith("https://")),
  coverCredit: z.string(),
  sourceUrl: z.nullable(z.string()),
});

export interface SnapshotBook {
  kind: "book" | "music";
  title: string;
  author: string;
  kdc: string;
  category: string;
  isbn13: string;
  publisher: string;
  pubYear: number;
  pages: number | null;
  sourceUrl: string | null;
  source: "openlibrary" | "yes24";
  coverUrl: string | null;
  coverCredit: string | null;
}

// 표지 주소(YES24 이미지)는 `pnpm snapshot:covers`가 covers.json에 따로 적는다. 책 목록을 다시 만들어도 남는다.
const coversSchema = z.record(
  z.string(),
  z.object({ coverUrl: z.string().check(z.startsWith("https://")), coverCredit: z.string() }),
);
const covers = coversSchema.parse(rawCovers);

const openLibrary: SnapshotBook[] = z
  .array(openLibrarySchema)
  .parse(raw)
  .map((b) => ({
    ...b,
    kind: "book",
    source: "openlibrary",
    coverUrl: covers[b.isbn13]?.coverUrl ?? null,
    coverCredit: covers[b.isbn13]?.coverCredit ?? null,
  }));

const yes24: SnapshotBook[] = z
  .array(yes24Schema)
  .parse(rawYes24)
  .filter((b) => !openLibrary.some((o) => o.isbn13 === b.isbn13)) // 같은 ISBN은 Open Library 쪽을 쓴다
  .map((b) => ({ ...b, source: "yes24" }));

/** 장서로 들이지 않고 '들일 후보'로 남겨 둘 권수(장서 들이기 화면 시연용). Open Library 쪽 끝부분이다. */
export const CANDIDATE_COUNT = 14;

export const candidateBooks = openLibrary.slice(openLibrary.length - CANDIDATE_COUNT);
// 장서: Open Library 도서 → YES24 도서·음반(분류를 넓힌 책). 마지막 6종이 최근 들인 신착이 된다.
export const holdingBooks = [
  ...openLibrary.slice(0, openLibrary.length - CANDIDATE_COUNT),
  ...yes24,
];
export const snapshotBooks: SnapshotBook[] = [...holdingBooks, ...candidateBooks];

// Open Library(CC0)에서 가져온 실제 도서 서지 정보 스냅숏과, 분류를 넓히려고 YES24에서 고른 도서·음반,
// 장서 확대(1.2.0)로 더한 도서(Open Library 우선, 없으면 YES24)·음반(MusicBrainz, CC0). 소개 글은 넣지 않고, 표지는 YES24 이미지 주소만 둔다.
// YES24 키가 없거나 YES24에 닿지 않을 때 검색·장서 들이기가 이 데이터로 동작한다.
import * as z from "zod/mini";

// with { type: "json" }: JSON 파일을 모듈로 가져오는 표준 문법(import 속성)
import rawAlbums from "./albums.json" with { type: "json" };
import raw from "./books.json" with { type: "json" };
import rawCovers from "./covers.json" with { type: "json" };
import rawExpansion from "./expansion-books.json" with { type: "json" };
import rawYes24 from "./yes24-books.json" with { type: "json" };

// 저장소의 JSON도 스크립트가 만든 바깥 데이터라 불러올 때 스키마로 한 번 확인합니다.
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

// 장서 확대(`pnpm snapshot:expansion`): 도서·음반 모두 같은 모양. 표지가 없으면 생성 표지를 쓴다.
const expansionSchema = z.object({
  kind: z.enum(["book", "music"]),
  isbn13: z.string().check(z.regex(/^\d{13}$/)),
  title: z.string().check(z.minLength(1)),
  author: z.string().check(z.minLength(1)),
  publisher: z.string(),
  pubYear: z.number().check(z.int(), z.minimum(1000), z.maximum(2100)),
  pages: z.nullable(z.number()),
  kdc: z.string().check(z.regex(/^\d00$/)),
  category: z.string().check(z.minLength(1)),
  coverUrl: z.nullable(z.string().check(z.startsWith("https://"))),
  coverCredit: z.nullable(z.string()),
  source: z.enum(["openlibrary", "yes24", "musicbrainz"]),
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
  source: "openlibrary" | "yes24" | "musicbrainz";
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

/** 장서로 들이지 않고 '들일 후보'로 남겨 둘 권수(장서 들이기 화면 시연용). Open Library 쪽 끝부분이다. */
export const CANDIDATE_COUNT = 14;

const yes24: SnapshotBook[] = z
  .array(yes24Schema)
  .parse(rawYes24)
  .filter((b) => !openLibrary.some((o) => o.isbn13 === b.isbn13)) // 같은 ISBN은 Open Library 쪽을 쓴다
  .map((b) => ({ ...b, source: "yes24" }));

// 이미 나온 ISBN은 확대 자료에서 빼 같은 책이 두 번 들어가지 않게 합니다.
const known = new Set([...openLibrary, ...yes24].map((b) => b.isbn13));
const expansionBooks: SnapshotBook[] = z
  .array(expansionSchema)
  .parse(rawExpansion)
  .filter((b) => !known.has(b.isbn13));
const albums: SnapshotBook[] = z
  .array(expansionSchema)
  .parse(rawAlbums)
  .filter((b) => !known.has(b.isbn13));
// 최근 들인 신착(끝의 6종)은 확대 도서 마지막 3권과 마크툽(MAKTUB) Red Moon 음반으로 한다.
const isRedMoon = (b: SnapshotBook) => b.kind === "music" && b.title.startsWith("Red Moon");
const expansion: SnapshotBook[] = [
  ...expansionBooks.slice(0, -3),
  ...albums.filter((b) => !isRedMoon(b)),
  ...expansionBooks.slice(-3),
  ...albums.filter(isRedMoon),
];

/** 장서 들이기 후보를 뺀 Open Library 장서 권수 + YES24 큐레이션 = 장서 확대 자료가 시작하는 자리 */
export const EXPANSION_START = openLibrary.length - CANDIDATE_COUNT + yes24.length;

export const candidateBooks = openLibrary.slice(openLibrary.length - CANDIDATE_COUNT);
// 장서: Open Library 도서 → YES24 도서·음반(분류를 넓힌 책) → 장서 확대 도서·음반. 마지막 6종이 최근 들인 신착이 된다.
export const holdingBooks = [
  ...openLibrary.slice(0, openLibrary.length - CANDIDATE_COUNT),
  ...yes24,
  ...expansion,
];
export const snapshotBooks: SnapshotBook[] = [...holdingBooks, ...candidateBooks];

// 장서 확대 스냅숏 만들기: expansion-picks.ts의 도서·음반을 찾아 서지 정보만 적는다.
// - 도서: Open Library(데이터 CC0)에서 한국어 판본(ISBN 978-89·979-11)을 찾는다. 없으면 YES24 Open API 검색 결과를 쓴다.
//   찾은 ISBN은 YES24 상품 정보로 한 번 더 맞춰 보고, 한국어 출판사 이름·쪽수·표지 주소(링크만)를 채운다.
// - 음반: MusicBrainz(데이터 CC0)에서 발매본(바코드가 있는 것)을 찾는다. 표지는 YES24에 같은 바코드 상품이 있을 때만 링크한다.
// 소개 글·표지 그림 파일은 넣지 않는다. 결과: src/snapshot/expansion-books.json, src/snapshot/albums.json
// 실행: YES24_API_KEY=… pnpm snapshot:expansion (네트워크 필요, Open Library·MusicBrainz는 요청 사이 1초 이상 쉼)
// R0_APPEND=1을 주면 이미 만든 두 파일을 남기고, 아직 없는 자료만 더 찾는다(목록을 늘렸을 때).
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import * as z from "zod/mini";

import { albumPicks, type BookPick, bookPicks, excludedIsbns } from "./expansion-picks.ts";

const apiKey = process.env["YES24_API_KEY"];
if (!apiKey) throw new Error("YES24_API_KEY 환경 변수가 필요합니다.");
const key: string = apiKey;
const USER_AGENT = "R0-snapshot/1.2 (bibliographic metadata)";
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const compact = (s: string) =>
  s
    .normalize("NFC")
    .replace(/[\s·.,:;'"「」『』()[\]!?~\-–—<>=+]/g, "")
    .toLowerCase();

// 이미 스냅숏에 있는 자료는 다시 넣지 않는다(같은 ISBN·바코드, 또는 같은 제목·저자).
const existingSchema = z.array(
  z.object({ isbn13: z.string(), title: z.string(), author: z.string() }),
);
const existing = [
  ...existingSchema.parse(
    JSON.parse(
      await readFile(path.join(import.meta.dirname, "../src/snapshot/books.json"), "utf8"),
    ),
  ),
  ...existingSchema.parse(
    JSON.parse(
      await readFile(path.join(import.meta.dirname, "../src/snapshot/yes24-books.json"), "utf8"),
    ),
  ),
];
const seen = new Set([...existing.map((b) => b.isbn13), ...excludedIsbns]);
const seenTitles = new Set(existing.map((b) => compact(b.title)));

const dir = path.join(import.meta.dirname, "../src/snapshot");
const append = process.env["R0_APPEND"] === "1";
const previousSchema = z.array(
  z.looseObject({ isbn13: z.string(), title: z.string(), category: z.string() }),
);
async function previous(file: string) {
  if (!append) return [];
  return previousSchema.parse(JSON.parse(await readFile(path.join(dir, file), "utf8")));
}
const previousBooks = await previous("expansion-books.json");
const previousAlbums = await previous("albums.json");
for (const b of [...previousBooks, ...previousAlbums]) seen.add(b.isbn13);
/** 이어서 실행할 때 이미 찾은 자료인지(같은 분야에서 제목이 들어 있으면 찾은 것으로 본다) */
const found = (list: typeof previousBooks, title: string, category: string) =>
  list.some((b) => b.category === category && compact(b.title).includes(compact(title)));

function matches(names: string, match: string): boolean {
  const text = names.normalize("NFC").toLowerCase();
  return match
    .split("|")
    .some((token) => token === "__none__" || text.includes(token.normalize("NFC").toLowerCase()));
}

// ── YES24(외부 입력이라 필요한 칸만 검증) ──
const yesItem = z.object({
  title: z._default(z.string(), ""),
  author: z._default(z.string(), ""),
  publisher: z._default(z.string(), ""),
  isbn13: z._default(z.string(), ""),
  publishDate: z._default(z.string(), ""),
  pages: z._default(z.nullable(z.number()), null),
  cover: z._default(z.string(), ""),
  link: z._default(z.string(), ""),
  goodsType: z._default(z.string(), ""),
});
type YesItem = z.infer<typeof yesItem>;
const yesList = z.object({
  data: z.object({ items: z._default(z.array(yesItem), []) }),
});

async function yes24(endpoint: string, params: Record<string, string>): Promise<YesItem[]> {
  const url = new URL(`https://apis.yes24.com/v1/goods/${endpoint}`);
  url.search = new URLSearchParams(params).toString();
  const res = await fetch(url, { headers: { "X-Api-Key": key } });
  await delay(250);
  if (!res.ok) return [];
  return yesList.parse(await res.json()).data.items;
}
const yesByIsbn = async (isbn13: string) =>
  (await yes24("itemDetail", { searchType: "ISBN13", query: isbn13 })).find(
    (i) => i.isbn13 === isbn13,
  );

/** 저자 칸의 역할 표시(저·역·글·그림)를 걷어 낸다. */
function cleanAuthor(author: string): string {
  return author
    .split(/[,/]/)
    .map((a) =>
      a
        .replace(/\([^)]*\)/g, "")
        .replace(
          /\s+(원저|원작|저|역|글|그림|지음|옮김|엮음|감수|공저|편저|편|평역|해설|공역)$/,
          "",
        )
        .trim(),
    )
    .filter(Boolean)
    .slice(0, 1)
    .join(", ");
}
/** 상품 제목 끝의 판·장정 표시를 걷어 낸다. */
const cleanTitle = (title: string) =>
  title
    .replace(
      /\s*[[(](개정|양장|무선|리커버|특별|한정|스페셜|에디션|보급|반양장|합본|큰글|일반)[^\])]*[\])]/g,
      "",
    )
    .trim();

// ── Open Library ──
const olEdition = z.object({
  key: z.optional(z.string()),
  isbn: z.optional(z.array(z.string())),
  publish_date: z.optional(z.array(z.string())),
  language: z.optional(z.array(z.string())),
});
const olResponse = z.object({
  docs: z.optional(
    z.array(
      z.object({
        author_name: z.optional(z.array(z.string())),
        number_of_pages_median: z.optional(z.number()),
        editions: z.optional(z.object({ docs: z.optional(z.array(olEdition)) })),
      }),
    ),
  ),
});

async function openLibrary(pick: BookPick) {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", `title:${pick.title} language:kor`);
  url.searchParams.set(
    "fields",
    "key,author_name,number_of_pages_median,editions,editions.key,editions.isbn,editions.publish_date,editions.language",
  );
  url.searchParams.set("limit", "8");
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  await delay(1000);
  if (!res.ok) return null;
  for (const doc of olResponse.parse(await res.json()).docs ?? []) {
    if (!matches((doc.author_name ?? []).join(" / "), pick.match)) continue;
    for (const ed of doc.editions?.docs ?? []) {
      if (!ed.language?.includes("kor")) continue;
      const isbn13 = (ed.isbn ?? []).find((i) => /^(97889|97911)\d{8}$/.test(i));
      const year = ed.publish_date?.map((d) => d.match(/(1[89]|20)\d{2}/)?.[0]).find(Boolean);
      if (!isbn13 || !year || seen.has(isbn13)) continue;
      return {
        isbn13,
        pubYear: Number(year),
        pages: doc.number_of_pages_median ?? null,
        sourceUrl: `https://openlibrary.org${ed.key ?? ""}`,
      };
    }
  }
  return null;
}

const SKIP =
  /세트|박스|패키지|굿즈|캘린더|포스터|컬러링|필사|워크북|오디오|전자책|요약|해설서|원서|영문판|English|만화로/;

async function yes24Search(pick: BookPick) {
  const title = pick.alt ?? pick.title;
  // 제목+저자로 먼저, 없으면 제목만으로 더 넓게 찾는다.
  for (const [query, pageSize] of [
    [`${title} ${pick.author}`, "20"],
    [title, "40"],
  ] as const) {
    const items = await yes24("itemList", { query, category: "BOOK", sort: "RELATION", pageSize });
    const hit = items.find(
      (i) =>
        compact(i.title).includes(compact(title)) &&
        /^97[89]\d{10}$/.test(i.isbn13) &&
        !seen.has(i.isbn13) &&
        matches(i.author, pick.match) &&
        (pick.category === "만화" || !/만화|코믹|웹툰/.test(i.title)) &&
        !SKIP.test(i.title),
    );
    if (hit) return hit;
  }
  return undefined;
}

const books: unknown[] = [...previousBooks];
const bookMisses: string[] = [];
for (const pick of bookPicks) {
  if (found(previousBooks, pick.alt ?? pick.title, pick.category)) continue;
  if (seenTitles.has(compact(pick.title))) {
    bookMisses.push(`${pick.title}(이미 있음)`);
    continue;
  }
  try {
    const ol = await openLibrary(pick);
    if (ol) {
      // Open Library 판본을 YES24 상품과 맞춰 본다. 상품이 없으면 출판사를 모르니 넣지 않는다.
      const item = await yesByIsbn(ol.isbn13);
      if (item?.publisher) {
        seen.add(ol.isbn13);
        seenTitles.add(compact(pick.title));
        books.push({
          kind: "book",
          isbn13: ol.isbn13,
          title: pick.title,
          author: pick.author,
          publisher: item.publisher,
          pubYear: ol.pubYear,
          // 쪽수는 그 판본(YES24 상품)의 것을 먼저 쓴다. 없으면 Open Library 작품의 중간값
          pages: item.pages && item.pages > 0 ? item.pages : ol.pages,
          kdc: pick.kdc,
          category: pick.category,
          coverUrl: item.cover.startsWith("https://") ? item.cover : null,
          coverCredit: item.cover.startsWith("https://") ? "표지: YES24" : null,
          source: "openlibrary",
          sourceUrl: ol.sourceUrl,
        });
        console.info(`✓ OL ${pick.title} ${ol.isbn13} ${item.publisher} ${ol.pubYear}`);
        continue;
      }
    }
    const hit = await yes24Search(pick);
    if (!hit) {
      bookMisses.push(pick.title);
      console.info(`· ${pick.title} 못 찾음`);
      continue;
    }
    seen.add(hit.isbn13);
    seenTitles.add(compact(pick.title));
    const year = Number(hit.publishDate.slice(0, 4));
    if (!year) {
      bookMisses.push(`${pick.title}(연도 없음)`);
      continue;
    }
    books.push({
      kind: "book",
      isbn13: hit.isbn13,
      title: cleanTitle(hit.title),
      author: cleanAuthor(hit.author) || pick.author,
      publisher: hit.publisher || "출판사 미상",
      pubYear: year,
      pages: hit.pages && hit.pages > 0 ? hit.pages : null,
      kdc: pick.kdc,
      category: pick.category,
      coverUrl: hit.cover.startsWith("https://") ? hit.cover : null,
      coverCredit: hit.cover.startsWith("https://") ? "표지: YES24" : null,
      source: "yes24",
      sourceUrl: hit.link || null,
    });
    console.info(`✓ Y24 ${hit.title} ${hit.isbn13} ${hit.publisher} ${year}`);
  } catch (error) {
    bookMisses.push(`${pick.title}(오류)`);
    console.error(`! ${pick.title}`, error);
  }
}

// ── MusicBrainz ──
const mbRelease = z.object({
  id: z.string(),
  title: z.string(),
  date: z.optional(z.string()),
  country: z.optional(z.string()),
  barcode: z.optional(z.nullable(z.string())),
  "artist-credit": z.optional(z.array(z.object({ name: z.string() }))),
  "label-info": z.optional(
    z.array(z.object({ label: z.optional(z.nullable(z.object({ name: z.string() }))) })),
  ),
  media: z.optional(z.array(z.object({ format: z.optional(z.nullable(z.string())) }))),
});
const mbResponse = z.object({ releases: z.optional(z.array(mbRelease)) });

/** EAN-13 검사 숫자가 맞는지 본다. 12자리 UPC는 앞에 0을 붙여 EAN-13으로 바꾼다. */
function ean13(barcode: string | null | undefined): string | null {
  if (!barcode) return null;
  const code = /^\d{12}$/.test(barcode) ? `0${barcode}` : barcode;
  if (!/^\d{13}$/.test(code)) return null;
  const digits = [...code].map(Number);
  const sum = digits.slice(0, 12).reduce((s, d, i) => s + d * (i % 2 === 0 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === digits[12] ? code : null;
}

async function musicBrainz(query: string) {
  const url = new URL("https://musicbrainz.org/ws/2/release/");
  url.search = new URLSearchParams({ query, fmt: "json", limit: "25" }).toString();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    await delay(1200);
    if (res.ok) return mbResponse.parse(await res.json()).releases ?? [];
    await delay(3000 * (attempt + 1)); // 503(바쁨)이면 조금 기다렸다가 다시
  }
  return [];
}

const KOREAN = new Set(["가요", "인디·록"]);
const albums: unknown[] = [...previousAlbums];
const albumMisses: string[] = [];
for (const pick of albumPicks) {
  if (previousAlbums.some((a) => compact(a.title) === compact(pick.title))) continue;
  const escaped = (s: string) => s.replace(/[\\"]/g, "\\$&");
  const artists = pick.match
    .split("|")
    .map((a) => `artist:"${escaped(a)}"`)
    .join(" OR ");
  const releases = await musicBrainz(`release:"${escaped(pick.title)}" AND (${artists})`);
  const candidates = releases
    .filter(
      (r) =>
        compact(r.title) === compact(pick.title) &&
        matches((r["artist-credit"] ?? []).map((a) => a.name).join(" / "), pick.match) &&
        ean13(r.barcode) !== null &&
        (r.date ?? "").length >= 4,
    )
    .filter((r) => {
      const code = ean13(r.barcode);
      return code !== null && !seen.has(code);
    })
    .sort((a, b) => {
      // 실물(CD·LP) 발매본을 먼저, 국내 음반은 한국 발매본을, 그다음 가장 이른 발매본을 고른다.
      // 실물이 없는 음반(예: 디지털 싱글)은 디지털 발매본의 바코드를 쓴다.
      const physical = (r: typeof a) =>
        (r.media ?? []).some((m) => /CD|Vinyl/i.test(m.format ?? "")) ? 0 : 1;
      const ka = KOREAN.has(pick.category) && a.country === "KR" ? 0 : 1;
      const kb = KOREAN.has(pick.category) && b.country === "KR" ? 0 : 1;
      return physical(a) - physical(b) || ka - kb || (a.date ?? "").localeCompare(b.date ?? "");
    });
  const hit = candidates[0];
  const code = ean13(hit?.barcode);
  if (!hit || !code) {
    albumMisses.push(`${pick.artist} - ${pick.title}`);
    console.info(`· ${pick.artist} - ${pick.title} 못 찾음`);
    continue;
  }
  seen.add(code);
  const cover = await yesByIsbn(code);
  const label = hit["label-info"]?.map((l) => l.label?.name).find((n) => n && n !== "[no label]");
  albums.push({
    kind: "music",
    isbn13: code,
    title: hit.title,
    author: pick.artist,
    publisher: label ?? "발매사 미상",
    pubYear: Number((hit.date ?? "").slice(0, 4)),
    pages: null,
    kdc: "600",
    category: pick.category,
    coverUrl: cover?.cover.startsWith("https://") ? cover.cover : null,
    coverCredit: cover?.cover.startsWith("https://") ? "표지: YES24" : null,
    source: "musicbrainz",
    sourceUrl: `https://musicbrainz.org/release/${hit.id}`,
  });
  console.info(`♪ ${pick.artist} - ${hit.title} ${code} ${label ?? ""} ${hit.date ?? ""}`);
}

await writeFile(path.join(dir, "expansion-books.json"), `${JSON.stringify(books, null, 2)}\n`);
await writeFile(path.join(dir, "albums.json"), `${JSON.stringify(albums, null, 2)}\n`);
console.info(
  `도서 ${books.length}/${bookPicks.length}권, 음반 ${albums.length}/${albumPicks.length}장`,
);
if (bookMisses.length > 0) console.info("도서 못 찾음:", bookMisses.join(", "));
if (albumMisses.length > 0) console.info("음반 못 찾음:", albumMisses.join(", "));

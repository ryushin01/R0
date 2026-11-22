// 도서 스냅숏 만들기: curated-books.ts의 제목·저자로 Open Library(데이터 CC0)에서 한국어 판본을 찾아
// ISBN·출판사·출판 연도·쪽수를 채운다. 결과는 src/snapshot/books.json(서지 정보만, 표지·소개 글 없음).
// 실행: pnpm snapshot:books (네트워크 필요, 요청 사이 1초 쉼)
import { writeFile } from "node:fs/promises";
import path from "node:path";

import * as z from "zod/mini";

import {
  authorSweeps,
  type CuratedBook,
  curatedBooks,
  excludedIsbns,
  titleSpacing,
} from "./curated-books.ts";

// Open Library 응답은 외부 입력이므로 필요한 칸만 검증한다.
const olEdition = z.object({
  key: z.optional(z.string()),
  title: z.optional(z.string()),
  publisher: z.optional(z.array(z.string())),
  isbn: z.optional(z.array(z.string())),
  publish_date: z.optional(z.array(z.string())),
  language: z.optional(z.array(z.string())),
});
const olDoc = z.object({
  title: z.optional(z.string()),
  author_name: z.optional(z.array(z.string())),
  number_of_pages_median: z.optional(z.number()),
  editions: z.optional(z.object({ docs: z.optional(z.array(olEdition)) })),
});
const olResponse = z.object({ docs: z.optional(z.array(olDoc)) });
type OlDoc = z.infer<typeof olDoc>;

// Open Library는 출판사를 매큔-라이샤워 로마자로 적는 일이 많아, 스냅숏에 나온 이름을 한국어로 바꾼다.
const PUBLISHERS: Record<string, string> = {
  "ch'angbi": "창비",
  changbi: "창비",
  "ch'angjak kwa pip'yŏngsa": "창작과비평사",
  minŭmsa: "민음사",
  minumsa: "민음사",
  "munhak tongne": "문학동네",
  munhakdongne: "문학동네",
  "munhak kwa chisŏngsa": "문학과지성사",
  "문학과 지성사": "문학과지성사",
  "yŏllin ch'aektŭl": "열린책들",
  "the open books": "열린책들",
  hangilsa: "한길사",
  "han'gilsa": "한길사",
  kimyŏngsa: "김영사",
  segyesa: "세계사",
  "segye sasangsa": "세계사",
  hyŏnamsa: "현암사",
  sigongsa: "시공사",
  "ŭnhaeng namu": "은행나무",
  sallim: "살림",
  pŏmusa: "범우사",
  sol: "솔",
  "(chu) sinwŏn munhwasa": "신원문화사",
  "areich'i k'oria": "알에이치코리아",
  "brown hill publishing co": "브라운힐",
  "ch'aek mandŭnŭn chip": "책만드는집",
  changnak: "장락",
  "chaŭm kwa moŭm": "자음과모음",
  "chungang books": "중앙북스",
  "ch'aek i innŭn maŭl": "책이있는마을",
  "ch'ŏnga ch'ulp'ansa": "청아출판사",
  haenaem: "해냄",
  "haeppit ch'ulp'ansa": "햇빛출판사",
  "han'garam yŏksa munhwa yŏn'guso": "한가람역사문화연구소",
  "hanyang ch'ulp'an": "한양출판",
  "hongik ch'ulp'ansa": "홍익출판사",
  "hunmin chŏngŭm": "훈민정음",
  "hyŏndae munhak": "현대문학",
  "indi p'eip'ŏ": "인디페이퍼",
  kasŏwŏn: "가서원",
  koryŏwŏn: "고려원",
  "kŭl nurim": "글누림",
  "munhak ak'ademi": "문학아카데미",
  "munhak sasangsa": "문학사상사",
  munidang: "문이당",
  "pich'ae": "비채",
  pogosa: "보고사",
  "p'urŭn sup": "푸른숲",
  "raendŏm hausŭ chungang": "랜덤하우스중앙",
  "saenggak ŭi namu": "생각의나무",
  "science books": "사이언스북스",
  serim: "세림",
  "sŏnggyun'gwan taehakkyo ch'ulp'anbu": "성균관대학교출판부",
  "tasan puksŭ": "다산북스",
  "tasan ch'aekpang": "다산책방",
  tolbege: "돌베개",
  "tonga ch'ulp'ansa": "동아출판사",
  "ton'ga ilbosa": "동아일보사",
  "tŏ sŭt'ori": "더스토리",
  "ungjin ch'ulp'an": "웅진출판",
  "wŏlgan esei ch'ulp'anbu": "월간에세이",
  yedam: "예담",
  yŏllimwŏn: "열림원",
  "yŏmyŏng ch'ulp'ansa": "여명출판사",
  usinsa: "우신사",
};

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function koreanIsbn(isbns: string[] = []): string | undefined {
  const isbn13 = isbns.filter((i) => /^97[89]\d{10}$/.test(i));
  return isbn13.find((i) => i.startsWith("97889") || i.startsWith("97911")) ?? undefined;
}

function publisherName(raw: string | undefined): string {
  if (!raw) return "출판사 미상";
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/[ʻʼʾ’]/g, "'")
    .replace(/[.,]$/, "");
  return PUBLISHERS[key] ?? raw.trim();
}

function authorMatches(doc: OlDoc, match: string): boolean {
  const names = (doc.author_name ?? []).join(" / ").normalize("NFC").toLowerCase();
  return match
    .split("|")
    .some((token) => token !== "__none__" && names.includes(token.normalize("NFC").toLowerCase()));
}

async function find({ title, match }: CuratedBook) {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", `title:${title} language:kor`);
  url.searchParams.set(
    "fields",
    "key,title,author_name,number_of_pages_median,editions,editions.key,editions.title,editions.publisher,editions.isbn,editions.publish_date,editions.language",
  );
  url.searchParams.set("limit", "8");
  const res = await fetch(url, {
    headers: { "User-Agent": "R0-snapshot/1.0 (bibliographic metadata)" },
  });
  if (!res.ok) throw new Error(`Open Library ${res.status}`);
  const body = olResponse.parse(await res.json());
  for (const doc of body.docs ?? []) {
    // 같은 제목의 다른 책을 고르지 않도록 저자 이름이 맞는 작품만 본다.
    if (!authorMatches(doc, match)) continue;
    for (const ed of doc.editions?.docs ?? []) {
      // 한국어 판본도 제목을 로마자·원제로 적은 경우가 있어 제목 대신 언어와 한국 ISBN(978-89, 979-11)으로 고른다.
      if (!ed.language?.includes("kor")) continue;
      const isbn13 = koreanIsbn(ed.isbn);
      const year = ed.publish_date?.map((d) => d.match(/(1[89]|20)\d{2}/)?.[0]).find(Boolean);
      if (!isbn13 || !year) continue;
      return {
        isbn13,
        publisher: publisherName(ed.publisher?.[0]),
        pubYear: Number(year),
        pages: doc.number_of_pages_median ?? null,
        sourceUrl: `https://openlibrary.org${ed.key ?? ""}`,
        olAuthor: doc.author_name?.[0] ?? "",
      };
    }
  }
  return null;
}

const out = [];
const seen = new Set<string>();
for (const book of curatedBooks) {
  try {
    const found = await find(book);
    if (found && !seen.has(found.isbn13)) {
      seen.add(found.isbn13);
      out.push({
        title: book.title,
        author: book.author,
        kdc: book.kdc,
        category: book.category,
        isbn13: found.isbn13,
        publisher: found.publisher,
        pubYear: found.pubYear,
        pages: found.pages,
        sourceUrl: found.sourceUrl,
        source: "openlibrary",
      });
      console.info(
        `✓ ${book.title} / ${book.author} ↔ ${found.olAuthor} ${found.isbn13} ${found.publisher} ${found.pubYear}`,
      );
    } else {
      console.info(`· ${book.title} 판본 없음`);
    }
  } catch (error) {
    console.error(`! ${book.title}`, error);
  }
  await delay(1000);
}

// 저자 이름으로 더 찾기
for (const sweep of authorSweeps) {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", `author:"${sweep.author}" language:kor`);
  url.searchParams.set(
    "fields",
    "key,title,author_name,number_of_pages_median,editions,editions.key,editions.title,editions.publisher,editions.isbn,editions.publish_date,editions.language",
  );
  url.searchParams.set("limit", "30");
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "R0-snapshot/1.0 (bibliographic metadata)" },
    });
    const body = olResponse.parse(await res.json());
    let added = 0;
    for (const doc of body.docs ?? []) {
      if (added >= 4) break;
      if (
        !(doc.author_name ?? []).some(
          (n) => n.replace(/\s/g, "") === sweep.author.replace(/\s/g, ""),
        )
      )
        continue;
      const ed = doc.editions?.docs?.[0];
      if (!ed?.title || !/[가-힣]/.test(ed.title) || !ed.language?.includes("kor")) continue;
      const isbn13 = koreanIsbn(ed.isbn);
      const year = ed.publish_date?.map((d) => d.match(/(1[89]|20)\d{2}/)?.[0]).find(Boolean);
      if (!isbn13 || !year || seen.has(isbn13) || excludedIsbns.has(isbn13)) continue;
      // 부제·권 표시는 그대로 두되 앞뒤 공백과 끝의 '/'를 정리한다.
      const raw = ed.title.replace(/\s*[/:]\s*$/, "").trim();
      const title = titleSpacing[raw] ?? raw;
      if (out.some((b) => b.title === title && b.author === sweep.author)) continue;
      seen.add(isbn13);
      out.push({
        title,
        author: sweep.author,
        kdc: sweep.kdc,
        category: sweep.category,
        isbn13,
        publisher: publisherName(ed.publisher?.[0]),
        pubYear: Number(year),
        pages: doc.number_of_pages_median ?? null,
        sourceUrl: `https://openlibrary.org${ed.key ?? ""}`,
        source: "openlibrary",
      });
      added += 1;
      console.info(`+ ${title} / ${sweep.author} ${isbn13}`);
    }
  } catch (error) {
    console.error(`! ${sweep.author}`, error);
  }
  await delay(1000);
}

const file = path.join(import.meta.dirname, "../src/snapshot/books.json");
await writeFile(file, `${JSON.stringify(out, null, 2)}\n`);
console.info(`${out.length}/${curatedBooks.length}권 → ${file}`);

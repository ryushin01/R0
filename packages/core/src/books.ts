// 장서 검색·상세·등록과 소식(피드).
import {
  type AddBookInput,
  addBookSchema,
  type BookDetail,
  bookDetailSchema,
  type BookSummary,
  bookSummarySchema,
  callNumber,
  copySchema,
  type FeedItem,
  feedItemSchema,
  initialConsonant,
  kdcClass,
  type SearchInput,
  searchQuerySchema,
  type SearchResult,
  updateCopySchema,
} from "@r0/domain";
import * as z from "zod/mini";

import type { Ctx } from "./context.ts";
import { countRow, many, newId, one, type Queryable } from "./db.ts";
import { DomainError } from "./errors.ts";
import { parseInput } from "./validate.ts";

// 책 표의 열을 화면 계약 이름(camelCase)으로 꺼내는 select 목록. 여러 질의가 같이 씁니다.
export const BOOK_COLUMNS = `b.id, b.kind, b.isbn13, b.title, b.author, b.publisher, b.pub_year as "pubYear",
  b.pages, b.kdc, b.category, b.cover_url as "coverUrl", b.cover_credit as "coverCredit",
  b.source, b.source_url as "sourceUrl", b.added_at as "addedAt"`;

/** 목록 열. `from ${SUMMARY_FROM}`과 함께 쓴다(누적 대출 수 `lc.n`). */
export const SUMMARY_COLUMNS = `${BOOK_COLUMNS},
  (select count(*) from copies c where c.book_id = b.id and c.status <> 'lost') as "totalCopies",
  (select count(*) from copies c where c.book_id = b.id and c.status = 'available') as "availableCopies",
  (select count(*) from reservations r where r.book_id = b.id and r.status = 'waiting') as "waitingReservations",
  coalesce(lc.n, 0) as "loanCount"`;

/**
 * 목록의 FROM 절: 책(b)과 책별 누적 대출 수(lc).
 * 누적 대출 수를 책마다 부분 질의로 세면 loans에 copy_id 색인(반납한 대출 포함)이 없어 책마다 대출 표 전체를
 * 훑었다(467권 × 대출 489건). 대출 표를 한 번만 훑어 책별로 묶은 뒤 붙인다.
 */
export const SUMMARY_FROM = `books b left join (
    select c.book_id, count(*) as n from loans l join copies c on c.id = l.copy_id group by c.book_id
  ) lc on lc.book_id = b.id`;

/** 제목의 첫소리 묶음(초성 검색용). 예) 채식주의자 → ㅊㅅㅈㅇㅈ */
export function titleInitials(title: string): string {
  // [...문자열]은 글자 단위 배열을 만듭니다(공백을 빼고 글자마다 첫소리).
  return [...title.replace(/\s/g, "")].map(initialConsonant).join("");
}

// LIKE에서 특별한 뜻이 있는 \·%·_ 앞에 \를 붙여, 검색어의 % 같은 글자가 와일드카드로 쓰이지 않게 합니다.
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (m) => `\\${m}`);
}

// 자리표시자 모음: 값을 넣으면 그 값의 번호($1, $2…)를 돌려줍니다. 조건을 붙이는 순서와 값 순서가 늘 맞습니다(SQL 주입 방지).
class Params {
  readonly values: unknown[] = [];
  add(value: unknown): string {
    this.values.push(value);
    return `$${this.values.length}`;
  }
}

/** 패싯이 하나씩 빼고 세는 조건(분류·연도·분야) */
type Dimension = "kdc" | "year" | "category";

/** 모든 패싯에 늘 걸리는 조건: 검색어·자료 유형·대출 가능 */
function commonConditions(query: z.infer<typeof searchQuerySchema>, params: Params): string[] {
  const where: string[] = [];
  const q = query.q?.trim();
  if (q) {
    // 검색어가 첫소리만(예: ㅊㅅㅈㅇㅈ)이면 미리 저장해 둔 제목 첫소리 열에서 찾습니다.
    if (/^[ㄱ-ㅎ]+$/.test(q)) {
      where.push(`b.initials like ${params.add(`%${escapeLike(q)}%`)}`);
    } else {
      const like = params.add(`%${escapeLike(q)}%`);
      // 띄어쓰기를 무시한 비교도 함께 합니다("채식 주의자"로도 찾게).
      const compact = params.add(`%${escapeLike(q.replace(/\s/g, ""))}%`);
      where.push(`(b.title ilike ${like} or replace(b.title, ' ', '') ilike ${compact}
        or b.author ilike ${like} or b.publisher ilike ${like} or b.category ilike ${like}
        or b.isbn13 = ${params.add(q.replace(/-/g, ""))})`);
    }
  }
  if (query.kind) where.push(`b.kind = ${params.add(query.kind)}`);
  if (query.available) {
    // 빌릴 수 있는 복본이 하나라도 있는 책만
    where.push(`exists (select 1 from copies c where c.book_id = b.id and c.status = 'available')`);
  }
  return where;
}

/** 패싯 하나의 조건(없으면 null) */
function dimensionCondition(
  query: z.infer<typeof searchQuerySchema>,
  params: Params,
  dimension: Dimension,
): string | null {
  switch (dimension) {
    case "kdc":
      // 고른 분류 중 하나(= any(배열))
      return query.kdc && query.kdc.length > 0
        ? `b.kdc = any(${params.add(query.kdc)}::text[])`
        : null;
    case "category":
      return query.category ? `b.category = ${params.add(query.category)}` : null;
    case "year": {
      const parts: string[] = [];
      if (query.yearFrom !== undefined) parts.push(`b.pub_year >= ${params.add(query.yearFrom)}`);
      if (query.yearTo !== undefined) parts.push(`b.pub_year <= ${params.add(query.yearTo)}`);
      return parts.length > 0 ? parts.join(" and ") : null;
    }
  }
}

const DIMENSIONS: Dimension[] = ["kdc", "category", "year"];

// 검색 조건 전체(공통 + 분류·분야·연도)를 where 절로
function buildWhere(query: z.infer<typeof searchQuerySchema>, params: Params) {
  const where = commonConditions(query, params);
  for (const d of DIMENSIONS) {
    const condition = dimensionCondition(query, params, d);
    if (condition) where.push(condition);
  }
  return where.length > 0 ? `where ${where.join(" and ")}` : "";
}

// 정렬. "relevance"(정확도)는 제목이 똑같으면 100점, 앞부분이 같으면 60점, 들어 있으면 40점, 저자에 있으면 25점을 더해 높은 순
function orderBy(query: z.infer<typeof searchQuerySchema>, params: Params): string {
  switch (query.sort) {
    case "newest":
      return `b.pub_year desc, b.title`;
    case "oldest":
      return `b.pub_year asc, b.title`;
    case "title":
      return `b.title`;
    case "popular":
      return `"loanCount" desc, b.title`;
    case "relevance": {
      const q = query.q?.trim();
      // 검색어가 없거나 첫소리 검색이면 정확도를 매길 수 없어 많이 빌린 순
      if (!q || /^[ㄱ-ㅎ]+$/.test(q)) return `"loanCount" desc, b.title`;
      const exact = params.add(q);
      const prefix = params.add(`${escapeLike(q)}%`);
      const like = params.add(`%${escapeLike(q)}%`);
      return `(case when b.title = ${exact} then 100 when b.title ilike ${prefix} then 60
        when b.title ilike ${like} then 40 else 0 end
        + case when b.author ilike ${like} then 25 else 0 end) desc, "loanCount" desc, b.title`;
    }
  }
}

export function createBooks(ctx: Ctx) {
  const { db } = ctx;

  /**
   * 전체 건수와 패싯(분류·연도대·분야)을 한 질의로 센다. 검색어 조건(ILIKE)으로 장서를 한 번만 훑어
   * 차원별 조건을 참·거짓 열로 두고, 패싯마다 자기 차원만 빼고 센다(전에는 같은 조건으로 네 번 훑었다).
   */
  async function countAndFacets(query: z.infer<typeof searchQuerySchema>) {
    const params = new Params();
    const common = commonConditions(query, params);
    // 조건이 없는 차원은 "true"로 둡니다.
    const flag = (d: Dimension) => dimensionCondition(query, params, d) ?? "true";
    const row = await one(
      db,
      z.object({
        total: countRow.shape.n,
        kdc: z.array(z.object({ code: z.string(), count: countRow.shape.n })),
        decades: z.array(z.object({ decade: countRow.shape.n, count: countRow.shape.n })),
        categories: z.array(z.object({ name: z.string(), count: countRow.shape.n })),
      }),
      // materialized: 조건에 맞는 장서를 한 번만 계산해 두고 아래 네 집계가 함께 씁니다.
      `with m as materialized (
         select b.kdc, (b.pub_year / 10) * 10 as decade, b.category,
           (${flag("kdc")}) as k, (${flag("year")}) as y, (${flag("category")}) as c
         from books b ${common.length > 0 ? `where ${common.join(" and ")}` : ""}
       )
       select
         (select count(*) from m where k and y and c) as total,
         (select coalesce(json_agg(f order by f.code), '[]') from (
           select kdc as code, count(*) as count from m where y and c group by kdc) f) as kdc,
         (select coalesce(json_agg(f order by f.decade), '[]') from (
           select decade, count(*) as count from m where k and c group by decade) f) as decades,
         (select coalesce(json_agg(f order by f.count desc, f.name), '[]') from (
           select category as name, count(*) as count from m where k and y group by category) f)
           as categories`,
      params.values,
    );
    if (!row) throw new DomainError("unavailable", "검색 결과를 세지 못했습니다.");
    // 나머지 구조 분해: total만 떼고 나머지 칸을 facets로 묶습니다.
    const { total, ...facets } = row;
    return { total, facets };
  }

  async function search(input: SearchInput): Promise<SearchResult> {
    const query = parseInput(searchQuerySchema, input);
    // 연도 범위가 거꾸로면 그 칸 오류로 돌려줍니다.
    if (
      query.yearFrom !== undefined &&
      query.yearTo !== undefined &&
      query.yearFrom > query.yearTo
    ) {
      throw new DomainError("bad_request", "시작 연도가 끝 연도보다 늦습니다.", {
        yearFrom: "시작 연도가 끝 연도보다 늦습니다.",
      });
    }
    const params = new Params();
    const where = buildWhere(query, params);
    const order = orderBy(query, params);
    // 쪽 크기와 건너뛸 수(offset)도 자리표시자로
    const limit = params.add(query.size);
    const offset = params.add((query.page - 1) * query.size);
    const items = await many(
      db,
      bookSummarySchema,
      `select ${SUMMARY_COLUMNS} from ${SUMMARY_FROM} ${where} order by ${order} limit ${limit} offset ${offset}`,
      params.values,
    );

    const { total, facets } = await countAndFacets(query);
    return { items, total, page: query.page, size: query.size, facets };
  }

  async function getBook(id: string): Promise<BookDetail> {
    const book = await one(
      db,
      bookSummarySchema,
      `select ${SUMMARY_COLUMNS} from ${SUMMARY_FROM} where b.id = $1`,
      [id],
    );
    if (!book) throw new DomainError("not_found", "찾는 책이 없습니다.");
    // 소개 글은 목록에서 쓰지 않아 상세에서만 따로 읽습니다.
    const intro = await one(
      db,
      z.object({
        description: z.nullable(z.string()),
        toc: z.nullable(z.string()),
        authorBio: z.nullable(z.string()),
      }),
      `select description, toc, author_bio as "authorBio" from books where id = $1`,
      [id],
    );
    // 복본 목록. 대출 중인 복본이면 반납 예정일을 함께
    const copies = await many(
      db,
      copySchema,
      `select c.id, c.book_id as "bookId", c.call_number as "callNumber", c.location, c.status,
         c.acquired_at as "acquiredAt",
         (select l.due_at from loans l where l.copy_id = c.id and l.returned_at is null) as "dueAt"
       from copies c where c.book_id = $1 order by c.id`,
      [id],
    );
    return bookDetailSchema.parse({
      ...book,
      copies,
      description: intro?.description ?? null,
      toc: intro?.toc ?? null,
      authorBio: intro?.authorBio ?? null,
    });
  }

  // 관련 책: 같은 저자를 먼저, 그다음 같은 분야를 많이 빌린 순으로
  async function related(id: string, limit = 6): Promise<BookSummary[]> {
    return many(
      db,
      bookSummarySchema,
      `select ${SUMMARY_COLUMNS} from ${SUMMARY_FROM}
       where b.id <> $1 and (b.author = (select author from books where id = $1)
         or b.category = (select category from books where id = $1))
       order by (b.author = (select author from books where id = $1)) desc, "loanCount" desc, b.title
       limit $2`,
      [id, limit],
    );
  }

  async function newArrivals(limit = 12): Promise<BookSummary[]> {
    return many(
      db,
      bookSummarySchema,
      `select ${SUMMARY_COLUMNS} from ${SUMMARY_FROM} order by b.added_at desc, b.title limit $1`,
      [limit],
    );
  }

  async function feed(limit = 30): Promise<FeedItem[]> {
    return many(
      db,
      feedItemSchema,
      `select id, kind, title, body, book_id as "bookId", published_at as "publishedAt"
       from feed order by published_at desc limit $1`,
      [limit],
    );
  }

  // 복본 추가: 등록번호(R0-000123)는 DB 시퀀스로 겹치지 않게 매기고, 청구기호에 복본 번호(c.2)를 붙입니다.
  async function insertCopies(tx: Queryable, bookId: string, count: number, at: Date) {
    const book = await one(
      tx,
      z.object({ kdc: z.string(), category: z.string(), author: z.string(), title: z.string() }),
      "select kdc, category, author, title from books where id = $1",
      [bookId],
    );
    if (!book) throw new DomainError("not_found", "찾는 책이 없습니다.");
    const ids: string[] = [];
    const existing = await one(
      tx,
      countRow,
      "select count(*) as n from copies where book_id = $1",
      [bookId],
    );
    for (let i = 0; i < count; i += 1) {
      // nextval: 여러 사람이 동시에 들여도 같은 번호가 나오지 않는 DB 시퀀스
      const seq = await one(tx, countRow, "select nextval('copy_no_seq') as n");
      const id = `R0-${String(seq?.n ?? 0).padStart(6, "0")}`;
      const copyNo = (existing?.n ?? 0) + i + 1;
      const base = callNumber(book.kdc, book.category, book.author, book.title);
      await tx.query(
        `insert into copies (id, book_id, call_number, location, status, acquired_at)
         values ($1, $2, $3, $4, 'available', $5)`,
        // 첫 복본은 청구기호 그대로, 둘째부터 "c.2"처럼 복본 번호를 붙이고, 위치는 분류의 자료실
        [id, bookId, copyNo > 1 ? `${base} c.${copyNo}` : base, kdcClass(book.kdc).room, at],
      );
      ids.push(id);
    }
    return ids;
  }

  // 장서 등록: 같은 ISBN이 있으면 거절하고, 책·복본·신착 소식을 한 트랜잭션으로 넣습니다.
  async function addBook(input: AddBookInput | unknown): Promise<BookDetail> {
    const data = parseInput(addBookSchema, input);
    const now = ctx.now();
    await db.transaction(async (tx) => {
      const exists = await one(tx, countRow, "select count(*) as n from books where isbn13 = $1", [
        data.isbn13,
      ]);
      if ((exists?.n ?? 0) > 0) {
        throw new DomainError(
          "conflict",
          "이미 장서에 있는 ISBN입니다. 복본을 더하려면 책 상세에서 추가하세요.",
          {
            isbn13: "이미 장서에 있는 ISBN입니다.",
          },
        );
      }
      // id와 isbn13에 같은 값($1)을 넣습니다(책 id = ISBN).
      await tx.query(
        `insert into books (id, isbn13, title, author, publisher, pub_year, pages, kdc, category, initials,
           cover_url, cover_credit, source, source_url, added_at, description, toc, author_bio, kind)
         values ($1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
        [
          data.isbn13,
          data.title,
          data.author,
          data.publisher,
          data.pubYear,
          data.pages,
          data.kdc,
          data.category,
          titleInitials(data.title),
          data.coverUrl,
          data.coverCredit,
          data.source,
          data.sourceUrl,
          now,
          data.description,
          data.toc,
          data.authorBio,
          data.kind,
        ],
      );
      await insertCopies(tx, data.isbn13, data.copies, now);
      // 등록하면 이용자 앱 피드에 신착 소식이 자동으로 올라갑니다.
      await tx.query(
        `insert into feed (id, kind, title, body, book_id, published_at) values ($1, 'new_arrival', $2, $3, $4, $5)`,
        [
          newId(),
          `새로 들어온 책 · ${data.title}`,
          `${data.author} · ${data.publisher} · ${data.pubYear}`,
          data.isbn13,
          now,
        ],
      );
    });
    return getBook(data.isbn13);
  }

  async function addCopies(bookId: string, count: number): Promise<BookDetail> {
    const n = parseInput(z.coerce.number().check(z.int(), z.minimum(1), z.maximum(10)), count);
    await db.transaction((tx) => insertCopies(tx, bookId, n, ctx.now()));
    return getBook(bookId);
  }

  async function setCover(
    bookId: string,
    coverUrl: string,
    credit: string | null,
  ): Promise<BookDetail> {
    const { rows } = await db.query(
      "update books set cover_url = $2, cover_credit = $3 where id = $1 returning id",
      [bookId, coverUrl, credit],
    );
    if (rows.length === 0) throw new DomainError("not_found", "찾는 책이 없습니다.");
    return getBook(bookId);
  }

  async function updateCopy(copyId: string, input: unknown): Promise<BookDetail> {
    const data = parseInput(updateCopySchema, input);
    const copy = await one(
      db,
      z.object({ bookId: z.string(), status: z.string() }),
      `select book_id as "bookId", status from copies where id = $1`,
      [copyId],
    );
    if (!copy) throw new DomainError("not_found", "등록번호에 맞는 책이 없습니다.");
    // 대출·예약 흐름이 관리하는 상태는 여기서 바꾸지 못하게 막습니다.
    if (copy.status === "on_loan" || copy.status === "held") {
      throw new DomainError(
        "conflict",
        "대출 중이거나 예약 보관 중인 책은 상태를 바꿀 수 없습니다. 먼저 반납·예약을 처리하세요.",
      );
    }
    await db.query(
      // 위치를 보내지 않으면(coalesce) 원래 위치를 그대로 둡니다.
      "update copies set status = $2, location = coalesce($3, location) where id = $1",
      [copyId, data.status, data.location ?? null],
    );
    return getBook(copy.bookId);
  }

  async function postNotice(input: {
    kind: "notice" | "event";
    title: string;
    body: string;
  }): Promise<FeedItem> {
    const id = newId();
    const item = await one(
      db,
      feedItemSchema,
      `insert into feed (id, kind, title, body, book_id, published_at) values ($1, $2, $3, $4, null, $5)
       returning id, kind, title, body, book_id as "bookId", published_at as "publishedAt"`,
      [id, input.kind, input.title, input.body, ctx.now()],
    );
    if (!item) throw new DomainError("unavailable", "소식을 저장하지 못했습니다.");
    return item;
  }

  async function deleteNotice(id: string): Promise<void> {
    const { rows } = await db.query("delete from feed where id = $1 returning id", [id]);
    if (rows.length === 0) throw new DomainError("not_found", "지울 소식이 없습니다.");
  }

  // 여러 ISBN 중 이미 소장한 것만 Set으로(후보 목록의 "소장 중" 표시)
  async function ownedIsbns(isbns: string[]): Promise<Set<string>> {
    if (isbns.length === 0) return new Set();
    const rows = await many(
      db,
      z.object({ isbn13: z.string() }),
      "select isbn13 from books where isbn13 = any($1::text[])",
      [isbns],
    );
    return new Set(rows.map((r) => r.isbn13));
  }

  return {
    search,
    getBook,
    related,
    newArrivals,
    feed,
    addBook,
    addCopies,
    setCover,
    updateCopy,
    postNotice,
    deleteNotice,
    ownedIsbns,
  };
}

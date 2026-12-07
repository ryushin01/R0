// R0 API 계약. 서버(Fastify)·데모(MSW)·웹 클라이언트가 같은 스키마로 주고받는 값을 검증한다.
// 번들 크기를 줄이려고 zod/mini를 쓴다.
import * as z from "zod/mini";

// 날짜는 DB가 Date로, JSON은 글자로 주므로 둘 다 받아 ISO 글자로 맞춥니다.
const isoDateTime = z.pipe(
  z.union([z.date(), z.string()]),
  z.transform((v) => new Date(v).toISOString()),
);
const nullableIso = z.pipe(
  z.nullable(z.union([z.date(), z.string()])),
  z.transform((v) => (v === null ? null : new Date(v).toISOString())),
);
// PostgreSQL은 count 같은 큰 정수를 글자나 bigint로 돌려주므로 숫자로 바꿉니다.
const intLike = z.pipe(
  z.union([z.number(), z.string(), z.bigint()]),
  z.transform((v) => Number(v)),
);

export const roleSchema = z.enum(["patron", "librarian"]);
export type Role = z.infer<typeof roleSchema>;

export const copyStatusSchema = z.enum(["available", "on_loan", "held", "repair", "lost"]);
export type CopyStatus = z.infer<typeof copyStatusSchema>;

export const reservationStatusSchema = z.enum([
  "waiting",
  "ready",
  "fulfilled",
  "cancelled",
  "expired",
]);
export type ReservationStatus = z.infer<typeof reservationStatusSchema>;

/** 자료 유형: 도서, 음반(CD 등). 음반은 KDC 600(예술) 음악으로 분류한다. */
export const KINDS = ["book", "music"] as const;
export const kindSchema = z.enum(KINDS);
export type Kind = z.infer<typeof kindSchema>;

/** 서지 정보 출처. musicbrainz는 음반 서지(CC0)다. */
export const SOURCES = ["openlibrary", "aladin", "yes24", "musicbrainz", "manual"] as const;
export const sourceSchema = z.enum(SOURCES);
export type Source = z.infer<typeof sourceSchema>;

const SOURCE_LABELS: Record<Source, string> = {
  openlibrary: "Open Library (CC0)",
  aladin: "알라딘(서비스 종료)",
  yes24: "YES24",
  musicbrainz: "MusicBrainz (CC0)",
  manual: "도서관 직접 입력",
};
/** 화면에 보일 서지 출처 이름 */
export const sourceLabel = (source: Source): string => SOURCE_LABELS[source];

export const bookSchema = z.object({
  id: z.string(),
  kind: kindSchema,
  isbn13: z.string().check(z.regex(/^\d{13}$/)),
  title: z.string().check(z.minLength(1)),
  author: z.string().check(z.minLength(1)),
  publisher: z.string(),
  pubYear: intLike,
  pages: z.nullable(intLike),
  kdc: z.string().check(z.regex(/^\d00$/)),
  category: z.string(),
  coverUrl: z.nullable(z.string()),
  coverCredit: z.nullable(z.string()),
  source: sourceSchema,
  sourceUrl: z.nullable(z.string()),
  addedAt: isoDateTime,
});
export type Book = z.infer<typeof bookSchema>;

// z.extend: 앞 스키마에 칸을 더한 새 스키마(목록용 요약 = 책 + 복본·예약·대출 수)
export const bookSummarySchema = z.extend(bookSchema, {
  totalCopies: intLike,
  availableCopies: intLike,
  waitingReservations: intLike,
  loanCount: intLike,
});
export type BookSummary = z.infer<typeof bookSummarySchema>;

export const copySchema = z.object({
  id: z.string(),
  bookId: z.string(),
  callNumber: z.string(),
  location: z.string(),
  status: copyStatusSchema,
  acquiredAt: isoDateTime,
  dueAt: z.optional(nullableIso),
});
export type Copy = z.infer<typeof copySchema>;

export const bookDetailSchema = z.extend(bookSummarySchema, {
  copies: z.array(copySchema),
  /** 책소개·목차·작가 소개(출처에서 받은 글, 없으면 null) */
  description: z.nullable(z.string()),
  toc: z.nullable(z.string()),
  authorBio: z.nullable(z.string()),
});
export type BookDetail = z.infer<typeof bookDetailSchema>;

export const patronSchema = z.object({
  id: z.string(),
  cardNo: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  status: z.enum(["active", "suspended"]),
  suspendedUntil: nullableIso,
  createdAt: isoDateTime,
  activeLoans: z.optional(intLike),
  overdueLoans: z.optional(intLike),
});
export type Patron = z.infer<typeof patronSchema>;

export const loanSchema = z.object({
  id: z.string(),
  copyId: z.string(),
  bookId: z.string(),
  title: z.string(),
  author: z.string(),
  patronId: z.string(),
  patronName: z.string(),
  cardNo: z.string(),
  loanedAt: isoDateTime,
  dueAt: isoDateTime,
  returnedAt: nullableIso,
  renewCount: intLike,
  /** 오늘 기준 연체 일수(반납했으면 반납일 기준) */
  overdueDays: intLike,
  /** 이 책을 기다리는 예약이 있어 연장할 수 없는지 */
  reserved: z.boolean(),
});
export type Loan = z.infer<typeof loanSchema>;

export const reservationSchema = z.object({
  id: z.string(),
  bookId: z.string(),
  title: z.string(),
  author: z.string(),
  patronId: z.string(),
  patronName: z.string(),
  cardNo: z.string(),
  status: reservationStatusSchema,
  /** 대기 순번(대기 중일 때만) */
  position: z.nullable(intLike),
  copyId: z.nullable(z.string()),
  createdAt: isoDateTime,
  readyUntil: nullableIso,
});
export type Reservation = z.infer<typeof reservationSchema>;

export const messageSchema = z.object({
  id: z.string(),
  patronId: z.string(),
  sender: roleSchema,
  senderName: z.string(),
  body: z.string(),
  imageUrl: z.nullable(z.string()),
  createdAt: isoDateTime,
  readAt: nullableIso,
});
export type Message = z.infer<typeof messageSchema>;

export const threadSchema = z.object({
  patronId: z.string(),
  patronName: z.string(),
  cardNo: z.string(),
  lastBody: z.string(),
  lastAt: isoDateTime,
  unread: intLike,
});
export type Thread = z.infer<typeof threadSchema>;

export const feedItemSchema = z.object({
  id: z.string(),
  kind: z.enum(["notice", "new_arrival", "event"]),
  title: z.string(),
  body: z.string(),
  bookId: z.nullable(z.string()),
  publishedAt: isoDateTime,
});
export type FeedItem = z.infer<typeof feedItemSchema>;

export const statsSchema = z.object({
  totals: z.object({
    books: intLike,
    copies: intLike,
    patrons: intLike,
    activeLoans: intLike,
    overdueLoans: intLike,
    waitingReservations: intLike,
    readyReservations: intLike,
  }),
  loansByDay: z.array(z.object({ date: z.string(), count: intLike })),
  byKdc: z.array(z.object({ kdc: z.string(), books: intLike, loans: intLike })),
  popular: z.array(bookSummarySchema),
});
export type Stats = z.infer<typeof statsSchema>;

/** 장서 들이기 후보(YES24 검색 결과나 스냅숏) */
export const candidateSchema = z.object({
  kind: z._default(kindSchema, "book"),
  isbn13: z.string().check(z.regex(/^\d{13}$/)),
  title: z.string().check(z.minLength(1)),
  author: z.string().check(z.minLength(1)),
  publisher: z.string(),
  pubYear: intLike,
  pages: z.nullable(intLike),
  kdc: z.string().check(z.regex(/^\d00$/)),
  category: z.string(),
  coverUrl: z.nullable(z.string()),
  coverCredit: z.nullable(z.string()),
  source: sourceSchema,
  sourceUrl: z.nullable(z.string()),
  description: z._default(z.nullable(z.string()), null),
  toc: z._default(z.nullable(z.string()), null),
  authorBio: z._default(z.nullable(z.string()), null),
  owned: z.boolean(),
});
export type Candidate = z.infer<typeof candidateSchema>;

// ── 요청 ────────────────────────────────────────────────

export const SORTS = ["relevance", "newest", "oldest", "title", "popular"] as const;
export type Sort = (typeof SORTS)[number];

// 연도는 쿼리 글자로 오므로 coerce로 숫자로 바꿔 범위를 확인합니다.
const yearParam = z.optional(z.coerce.number().check(z.int(), z.minimum(1000), z.maximum(2100)));

export const searchQuerySchema = z.object({
  // 검색어는 앞뒤 공백을 자르고 100자까지
  q: z.optional(z.string().check(z.trim(), z.maxLength(100))),
  /** 자료 유형(없으면 도서·음반 모두) */
  kind: z.optional(kindSchema),
  /** 쉼표로 잇거나 여러 번 보낸 KDC 주류 */
  kdc: z.optional(z.array(z.string().check(z.regex(/^\d00$/)))),
  /** 분야(장르). 예) 추리소설, 판타지소설, 라이트노벨, 가요 */
  category: z.optional(z.string().check(z.trim(), z.minLength(1), z.maxLength(40))),
  yearFrom: yearParam,
  yearTo: yearParam,
  available: z.optional(z.boolean()),
  sort: z._default(z.enum(SORTS), "relevance"),
  // 쪽 번호·쪽 크기는 너무 큰 값으로 DB를 괴롭히지 못하게 상한을 둡니다.
  page: z._default(z.coerce.number().check(z.int(), z.minimum(1), z.maximum(1000)), 1),
  size: z._default(z.coerce.number().check(z.int(), z.minimum(1), z.maximum(100)), 20),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;
// z.input: 기본값이 있는 칸을 비워 보낼 수 있는 "넣는 쪽" 타입(z.infer는 기본값이 채워진 "나오는 쪽" 타입)
export type SearchInput = z.input<typeof searchQuerySchema>;

export const searchResultSchema = z.object({
  items: z.array(bookSummarySchema),
  total: intLike,
  page: intLike,
  size: intLike,
  facets: z.object({
    kdc: z.array(z.object({ code: z.string(), count: intLike })),
    decades: z.array(z.object({ decade: intLike, count: intLike })),
    /** 분야(장르)별 권수. 많은 순 */
    categories: z._default(z.array(z.object({ name: z.string(), count: intLike })), []),
  }),
});
export type SearchResult = z.infer<typeof searchResultSchema>;

export const patronLoginSchema = z.object({
  // 오류 문구를 스키마에 함께 두어 서버 응답과 화면 안내가 같은 문구를 씁니다.
  cardNo: z.string().check(z.trim(), z.regex(/^\d{8}$/, "이용증 번호는 숫자 8자리입니다.")),
  pin: z.string().check(z.regex(/^\d{4,6}$/, "비밀번호는 숫자 4~6자리입니다.")),
});
export const librarianLoginSchema = z.object({
  email: z.email("이메일 형식으로 입력하세요."),
  password: z.string().check(z.minLength(8, "비밀번호는 8자 이상입니다.")),
});
export const demoLoginSchema = z.object({ role: roleSchema });

export const checkoutSchema = z.object({
  cardNo: z.string().check(z.trim(), z.regex(/^\d{8}$/, "이용증 번호는 숫자 8자리입니다.")),
  copyId: z.string().check(z.trim(), z.regex(/^R0-\d{6}$/, "등록번호는 R0-000000 형식입니다.")),
});
export const checkinSchema = z.object({
  copyId: z.string().check(z.trim(), z.regex(/^R0-\d{6}$/, "등록번호는 R0-000000 형식입니다.")),
});
export const reserveSchema = z.object({ bookId: z.string().check(z.minLength(1)) });

export const addBookSchema = z.object({
  kind: z._default(kindSchema, "book"),
  isbn13: z.string().check(z.regex(/^\d{13}$/, "ISBN·바코드는 숫자 13자리입니다.")),
  title: z.string().check(z.trim(), z.minLength(1, "제목을 입력하세요."), z.maxLength(200)),
  author: z.string().check(z.trim(), z.minLength(1, "저자를 입력하세요."), z.maxLength(100)),
  publisher: z.string().check(z.trim(), z.minLength(1, "출판사를 입력하세요."), z.maxLength(100)),
  pubYear: z.coerce.number().check(z.int(), z.minimum(1400), z.maximum(2100)),
  pages: z._default(z.nullable(z.coerce.number().check(z.int(), z.minimum(1))), null),
  kdc: z.string().check(z.regex(/^\d00$/, "KDC 주류를 고르세요.")),
  category: z.string().check(z.trim(), z.minLength(1, "세부 분류를 입력하세요."), z.maxLength(40)),
  coverUrl: z._default(z.nullable(z.string()), null),
  coverCredit: z._default(z.nullable(z.string()), null),
  source: z._default(sourceSchema, "manual"),
  sourceUrl: z._default(z.nullable(z.string()), null),
  description: z._default(z.nullable(z.string().check(z.maxLength(5000))), null),
  toc: z._default(z.nullable(z.string().check(z.maxLength(5000))), null),
  authorBio: z._default(z.nullable(z.string().check(z.maxLength(3000))), null),
  copies: z._default(z.coerce.number().check(z.int(), z.minimum(1), z.maximum(10)), 1),
});
export type AddBookInput = z.input<typeof addBookSchema>;

export const updateCopySchema = z.object({
  status: z.enum(["available", "repair", "lost"]),
  location: z.optional(z.string().check(z.trim(), z.minLength(1), z.maxLength(40))),
});

export const sendMessageSchema = z.object({
  body: z.string().check(z.trim(), z.maxLength(1000)),
  // 대화 사진 주소. 데모는 그림을 data: 주소로 보내므로 길이 상한을 넉넉히 둡니다.
  imageUrl: z._default(z.nullable(z.string().check(z.maxLength(2_000_000))), null),
});

export const noticeSchema = z.object({
  kind: z.enum(["notice", "event"]),
  title: z.string().check(z.trim(), z.minLength(1, "제목을 입력하세요."), z.maxLength(80)),
  body: z.string().check(z.trim(), z.minLength(1, "내용을 입력하세요."), z.maxLength(2000)),
});

// ── 인증 ────────────────────────────────────────────────

/** JWT(jose) 클레임. 토큰을 읽은 뒤 이 스키마로 다시 검증한다. */
export const tokenClaimsSchema = z.object({
  sub: z.string().check(z.minLength(1)),
  role: roleSchema,
  name: z.string(),
  exp: z.number(),
});
export type TokenClaims = z.infer<typeof tokenClaimsSchema>;

export const sessionSchema = z.object({
  token: z.string(),
  user: z.object({ id: z.string(), name: z.string(), role: roleSchema, cardNo: z.string() }),
  expiresAt: z.string(),
});
export type Session = z.infer<typeof sessionSchema>;

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.optional(z.record(z.string(), z.string())),
  }),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

// ── 실시간(WebSocket) 메시지 ──────────────────────────────

// discriminatedUnion: type 값으로 어떤 모양인지 가려내는 유니언. switch(event.type) 안에서 TypeScript가 나머지 칸의 타입을 알아서 좁혀 줍니다.
export const clientEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("message.send"),
    /** 사서가 보낼 때 받는 이용자 */
    patronId: z.optional(z.string()),
    body: z.string().check(z.trim(), z.maxLength(1000)),
    imageUrl: z._default(z.nullable(z.string()), null),
  }),
  z.object({ type: z.literal("thread.read"), patronId: z.optional(z.string()) }),
  z.object({ type: z.literal("ping") }),
]);
export type ClientEvent = z.infer<typeof clientEventSchema>;

export const serverEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready"), role: roleSchema }),
  z.object({ type: z.literal("message.new"), message: messageSchema }),
  z.object({ type: z.literal("thread.read"), patronId: z.string(), by: roleSchema }),
  z.object({ type: z.literal("pong") }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);
export type ServerEvent = z.infer<typeof serverEventSchema>;

/** JSON 문자열을 받아 스키마로 검증한다. 형식이 틀리면 null. */
export function parseJson<T>(schema: z.ZodMiniType<T>, raw: string): T | null {
  // JSON.parse는 글자가 JSON이 아니면 예외를 던지므로 잡아서 null로 돌려줍니다.
  try {
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

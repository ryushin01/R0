// API 클라이언트. 응답은 모두 @r0/domain 스키마로 검증해 화면이 믿고 쓸 수 있게 한다.
import {
  apiErrorSchema,
  type BookDetail,
  bookDetailSchema,
  type BookSummary,
  bookSummarySchema,
  candidateSchema,
  type Copy,
  feedItemSchema,
  type Kind,
  loanSchema,
  messageSchema,
  patronSchema,
  reservationSchema,
  type SearchInput,
  searchResultSchema,
  type Session,
  sessionSchema,
  statsSchema,
  threadSchema,
} from "@r0/domain";
import ky from "ky";
import * as z from "zod/mini";

import type { SessionStore } from "./session.ts";

// 서버 오류를 화면이 다루기 쉬운 모양(상태·코드·칸별 오류)으로 담는 오류
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

/** 화면에 보일 오류 문구: 서버가 보낸 한국어 메시지가 있으면 그것을, 없으면 fallback */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

// 검색 조건을 쿼리 글자로. 기본값과 같은 조건은 빼서 캐시 키·주소를 짧게 합니다.
export function searchParams(input: SearchInput): URLSearchParams {
  const params = new URLSearchParams();
  if (input.q) params.set("q", input.q);
  if (input.kind) params.set("kind", input.kind);
  for (const k of input.kdc ?? []) params.append("kdc", k);
  if (input.category) params.set("category", input.category);
  if (input.yearFrom !== undefined && input.yearFrom !== "")
    params.set("yearFrom", String(input.yearFrom));
  if (input.yearTo !== undefined && input.yearTo !== "") params.set("yearTo", String(input.yearTo));
  if (input.available) params.set("available", "1");
  if (input.sort && input.sort !== "relevance") params.set("sort", input.sort);
  if (input.page && Number(input.page) > 1) params.set("page", String(input.page));
  if (input.size) params.set("size", String(input.size));
  return params;
}

const catalogResultSchema = z.object({
  source: z.enum(["yes24", "snapshot"]),
  fallback: z.boolean(),
  items: z.array(candidateSchema),
});
const okSchema = z.object({ ok: z.literal(true) });
const checkinSchema = z.object({ loan: loanSchema, heldFor: z.nullable(reservationSchema) });
const uploadSchema = z.object({ url: z.string() });

export function createApi(
  apiBase: string,
  sessions: SessionStore,
  // 테스트에서 가짜 fetch를 넣을 수 있게 받습니다. 기본은 화살표 함수로 감싸 호출할 때의 전역 fetch(MSW가 바꿔 끼운 것 포함)를 씁니다.
  fetcher: typeof fetch = (...a) => fetch(...a),
) {
  // ky 인스턴스. 재시도·제한 시간·HTTP 오류 예외는 끄고 이전 fetch 호출과 같게 아래에서 직접 처리한다.
  const http = ky.create({
    fetch: fetcher,
    // 상대 주소(예: "/api")는 fetch처럼 문서 주소를 기준으로 푼다.
    baseUrl: typeof document === "undefined" ? undefined : document.baseURI,
    retry: 0,
    timeout: false,
    throwHttpErrors: false,
    hooks: {
      beforeRequest: [
        // 저장된 로그인이 있으면 모든 요청에 Bearer 토큰을 붙입니다.
        ({ request }) => {
          const session = sessions.get();
          if (session) request.headers.set("authorization", `Bearer ${session.token}`);
        },
      ],
      afterResponse: [
        ({ request, response }) => {
          // 로그인을 실어 보낸 요청이 401이면 저장한 로그인을 지운다.
          if (response.status === 401 && request.headers.has("authorization")) sessions.set(null);
        },
      ],
    },
  });

  // 요청 하나: 보내고, 오류면 ApiError로, 성공이면 스키마로 확인한 값을 돌려줍니다. 화면은 검증된 타입만 받습니다.
  async function request<T>(
    schema: z.ZodMiniType<T>,
    path: string,
    init: { method?: string; body?: unknown; query?: URLSearchParams; form?: FormData } = {},
  ): Promise<T> {
    const qs = init.query?.toString();
    let res: Response;
    try {
      res = await http(`${apiBase}${path}${qs ? `?${qs}` : ""}`, {
        method: init.method ?? "GET",
        // 파일이면 FormData 그대로, 값이면 JSON으로 보냅니다.
        ...(init.form ? { body: init.form } : init.body !== undefined ? { json: init.body } : {}),
      });
      // 네트워크 자체가 끊긴 경우(상태 코드 0)
    } catch {
      throw new ApiError(0, "network", "서버에 닿지 않습니다. 잠시 후 다시 시도해 주세요.");
    }
    // 본문이 JSON이 아니어도(빈 응답 등) 멈추지 않게 null로
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const parsed = apiErrorSchema.safeParse(data);
      // 서버가 약속한 오류 모양이면 그 문구·칸별 오류를, 아니면 일반 문구를
      throw parsed.success
        ? new ApiError(
            res.status,
            parsed.data.error.code,
            parsed.data.error.message,
            parsed.data.error.fields,
          )
        : new ApiError(res.status, "unknown", "요청을 처리하지 못했습니다.");
    }
    // 성공 응답도 계약과 다르면 화면에 넘기지 않고 오류로 다룹니다.
    const parsed = schema.safeParse(data);
    if (!parsed.success)
      throw new ApiError(res.status, "invalid_response", "서버 응답 형식이 맞지 않습니다.");
    return parsed.data;
  }

  // POST 줄임 함수
  const post = <T>(schema: z.ZodMiniType<T>, path: string, body: unknown = {}) =>
    request(schema, path, { method: "POST", body });

  return {
    // 공개
    search: (input: SearchInput) =>
      request(searchResultSchema, "/books", { query: searchParams(input) }),
    book: (id: string): Promise<BookDetail> =>
      // 주소에 넣는 값은 encodeURIComponent로 /·? 같은 글자를 처리해 다른 경로로 바뀌지 않게 합니다.
      request(bookDetailSchema, `/books/${encodeURIComponent(id)}`),
    related: (id: string): Promise<BookSummary[]> =>
      request(z.array(bookSummarySchema), `/books/${encodeURIComponent(id)}/related`),
    newArrivals: () => request(z.array(bookSummarySchema), "/new-arrivals"),
    feed: () => request(z.array(feedItemSchema), "/feed"),
    loginPatron: (body: { cardNo: string; pin: string }): Promise<Session> =>
      post(sessionSchema, "/auth/patron", body),
    loginLibrarian: (body: { email: string; password: string }): Promise<Session> =>
      post(sessionSchema, "/auth/librarian", body),
    loginDemo: (role: "patron" | "librarian"): Promise<Session> =>
      post(sessionSchema, "/auth/demo", { role }),

    // 이용자
    me: () => request(patronSchema, "/me"),
    myLoans: (status: "active" | "returned" = "active") =>
      request(z.array(loanSchema), "/me/loans", { query: new URLSearchParams({ status }) }),
    renew: (loanId: string) => post(loanSchema, `/me/loans/${encodeURIComponent(loanId)}/renew`),
    myReservations: () => request(z.array(reservationSchema), "/me/reservations"),
    reserve: (bookId: string) => post(reservationSchema, "/reservations", { bookId }),
    cancelReservation: (id: string) =>
      request(reservationSchema, `/reservations/${encodeURIComponent(id)}`, { method: "DELETE" }),

    // 사서
    stats: () => request(statsSchema, "/admin/stats"),
    checkout: (body: { cardNo: string; copyId: string }) =>
      post(loanSchema, "/admin/checkout", body),
    checkin: (copyId: string) => post(checkinSchema, "/admin/checkin", { copyId }),
    loans: (status: "active" | "overdue" | "returned" | "all", q = "") =>
      request(z.array(loanSchema), "/admin/loans", {
        query: new URLSearchParams({ status, ...(q ? { q } : {}) }),
      }),
    adminRenew: (loanId: string) =>
      post(loanSchema, `/admin/loans/${encodeURIComponent(loanId)}/renew`),
    reservations: (status: "active" | "waiting" | "ready" | "closed" | "all") =>
      request(z.array(reservationSchema), "/admin/reservations", {
        query: new URLSearchParams({ status }),
      }),
    adminCancelReservation: (id: string) =>
      request(reservationSchema, `/admin/reservations/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    patrons: (q = "") =>
      request(z.array(patronSchema), "/admin/patrons", {
        query: new URLSearchParams(q ? { q } : {}),
      }),
    patron: (id: string) => request(patronSchema, `/admin/patrons/${encodeURIComponent(id)}`),
    patronLoans: (id: string) =>
      request(z.array(loanSchema), "/admin/loans", {
        query: new URLSearchParams({ status: "all", patronId: id }),
      }),
    liftSuspension: (id: string) =>
      post(patronSchema, `/admin/patrons/${encodeURIComponent(id)}/lift`),
    catalog: (q: string, kind: Kind = "book") =>
      request(catalogResultSchema, "/admin/catalog", {
        query: new URLSearchParams({ q, kind }),
      }),
    addBook: (body: Record<string, unknown>) => post(bookDetailSchema, "/admin/books", body),
    addCopies: (bookId: string, count: number) =>
      post(bookDetailSchema, `/admin/books/${encodeURIComponent(bookId)}/copies`, { count }),
    setCover: (bookId: string, coverUrl: string, coverCredit: string | null) =>
      request(bookDetailSchema, `/admin/books/${encodeURIComponent(bookId)}/cover`, {
        method: "PUT",
        body: { coverUrl, coverCredit },
      }),
    updateCopy: (
      copyId: string,
      // 대출 중·예약 보관 상태는 대출 흐름이 정하므로 여기서는 고를 수 없게 타입에서 뺍니다(Exclude).
      body: { status: Exclude<Copy["status"], "on_loan" | "held">; location?: string },
    ) =>
      request(bookDetailSchema, `/admin/copies/${encodeURIComponent(copyId)}`, {
        method: "PATCH",
        body,
      }),
    threads: () => request(z.array(threadSchema), "/admin/threads"),
    threadMessages: (patronId: string) =>
      request(z.array(messageSchema), `/admin/threads/${encodeURIComponent(patronId)}/messages`),
    sendToPatron: (patronId: string, body: string, imageUrl: string | null = null) =>
      post(messageSchema, `/admin/threads/${encodeURIComponent(patronId)}/messages`, {
        body,
        imageUrl,
      }),
    markThreadRead: (patronId: string) =>
      post(okSchema, `/admin/threads/${encodeURIComponent(patronId)}/read`),
    postNotice: (body: { kind: "notice" | "event"; title: string; body: string }) =>
      post(feedItemSchema, "/admin/feed", body),
    deleteNotice: (id: string) =>
      request(okSchema, `/admin/feed/${encodeURIComponent(id)}`, { method: "DELETE" }),
    upload: (file: File, kind: "cover" | "chat") => {
      const form = new FormData();
      form.set("file", file);
      return request(uploadSchema, "/uploads", {
        method: "POST",
        form,
        query: new URLSearchParams({ kind }),
      });
    },
  };
}

export type Api = ReturnType<typeof createApi>;

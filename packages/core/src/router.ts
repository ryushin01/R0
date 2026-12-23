// HTTP 경로 표. Fastify(서버)와 MSW(브라우저 데모)가 같은 표로 요청을 처리한다.
import { kindSchema, noticeSchema, type SearchInput, type Sort, SORTS } from "@r0/domain";
import * as z from "zod/mini";

import type { Actor } from "./context.ts";
import { DomainError } from "./errors.ts";
import type { Library } from "./library.ts";
import { parseInput } from "./validate.ts";

export interface ApiRequest {
  method: string;
  /** /api/… 경로(쿼리 제외) */
  path: string;
  query: URLSearchParams;
  body: unknown;
  authorization?: string | null;
}

export interface ApiResponse {
  status: number;
  body: unknown;
}

// 경로마다 누가 쓸 수 있는지: 누구나, 로그인한 사람, 사서만
type Access = "public" | "member" | "librarian";

interface RouteContext {
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
  actor: Actor | null;
}

interface Route {
  method: string;
  pattern: RegExp;
  keys: string[];
  run: (c: RouteContext) => Promise<unknown>;
}

// "/api/books/:id" 같은 경로를 정규식으로 바꾸고 :이름 자리를 꺼낼 이름 목록을 만듭니다.
function compile(path: string) {
  const keys: string[] = [];
  const source = path.replace(/:([a-zA-Z]+)/g, (_, key: string) => {
    keys.push(key);
    // :id 자리는 "/가 아닌 글자 하나 이상"으로 바꿉니다.
    return "([^/]+)";
  });
  // 끝의 /는 있어도 없어도 맞게(/?)
  return { pattern: new RegExp(`^${source}/?$`), keys };
}

// 주소 쿼리를 검색 입력으로 옮깁니다. 값 검사는 books.search가 스키마로 다시 합니다.
export function searchInputFromQuery(query: URLSearchParams): SearchInput {
  const kdc = query
    .getAll("kdc")
    // kdc=100,800처럼 쉼표로 잇거나 kdc=100&kdc=800처럼 여러 번 보내도 모두 받습니다.
    .flatMap((v) => v.split(","))
    .filter(Boolean);
  const available = query.get("available");
  const sort = query.get("sort");
  const isSort = (v: string | null): v is Sort => v !== null && SORTS.some((s) => s === v);
  const kind = kindSchema.safeParse(query.get("kind"));
  return {
    q: query.get("q") ?? undefined,
    kind: kind.success ? kind.data : undefined,
    kdc: kdc.length > 0 ? kdc : undefined,
    category: query.get("category") || undefined,
    yearFrom: query.get("yearFrom") || undefined,
    yearTo: query.get("yearTo") || undefined,
    available: available === "1" || available === "true" ? true : undefined,
    sort: isSort(sort) ? sort : undefined,
    page: query.get("page") || undefined,
    size: query.get("size") || undefined,
  };
}

// z.catch: 허용하지 않는 값이 오면 오류 대신 기본값("active")을 씁니다.
const loanFilter = z.catch(z.enum(["active", "overdue", "returned", "all"]), "active");
const reservationFilter = z.catch(
  z.enum(["active", "waiting", "ready", "closed", "all"]),
  "active",
);

export function createRouter(lib: Library) {
  const routes: Route[] = [];
  /** 로그인이 필요한 경로. access가 librarian이면 사서만 */
  const add = (
    method: string,
    path: string,
    // Exclude<Access, "public">: 세 값 중 public만 뺀 타입(로그인이 필요한 경로만 add로 등록)
    access: Exclude<Access, "public">,
    handler: (c: RouteContext & { actor: Actor }) => Promise<unknown>,
  ) => {
    routes.push({
      method,
      ...compile(path),
      run: async (c) => {
        // 로그인 확인(401)과 권한 확인(403)을 경로마다 반복하지 않고 여기서 한 번에 합니다.
        if (!c.actor) throw new DomainError("unauthorized", "로그인이 필요합니다.");
        if (access === "librarian" && c.actor.role !== "librarian") {
          throw new DomainError("forbidden", "사서만 쓸 수 있는 기능입니다.");
        }
        // 여기서부터 actor가 null이 아님을 타입에도 알려 넘깁니다.
        return handler({ ...c, actor: c.actor });
      },
    });
  };
  // 로그인 없이 쓰는 경로
  const open = (method: string, path: string, handler: (c: RouteContext) => Promise<unknown>) => {
    routes.push({ method, ...compile(path), run: handler });
  };
  const { books, circulation, people, messages } = lib;

  // 공개
  open("GET", "/api/health", async () => ({
    ok: true,
    demo: lib.ctx.demo,
    time: lib.ctx.now().toISOString(),
  }));
  open("GET", "/api/books", async ({ query }) => books.search(searchInputFromQuery(query)));
  // params.id는 경로가 맞았다면 늘 있지만, 타입상 undefined일 수 있어 ""로 대신합니다.
  open("GET", "/api/books/:id", async ({ params }) => books.getBook(params.id ?? ""));
  open("GET", "/api/books/:id/related", async ({ params }) => books.related(params.id ?? ""));
  open("GET", "/api/new-arrivals", async () => books.newArrivals());
  open("GET", "/api/feed", async () => books.feed());
  open("POST", "/api/auth/patron", async ({ body }) => people.loginPatron(body));
  open("POST", "/api/auth/librarian", async ({ body }) => people.loginLibrarian(body));
  open("POST", "/api/auth/demo", async ({ body }) => people.loginDemo(body));
  open("POST", "/api/auth/authorize", async ({ body }) =>
    people.authorize(
      parseInput(
        z.object({
          cardNo: z.string(),
          pin: z.string(),
          challenge: z.string(),
          redirectUri: z.string(),
        }),
        body,
      ),
    ),
  );
  open("POST", "/api/auth/token", async ({ body }) => people.exchange(body));

  // 로그인한 이용자(사서도 자기 정보는 볼 수 있음)
  add("GET", "/api/me", "member", async ({ actor }) => people.me(actor));
  add("GET", "/api/me/loans", "member", async ({ actor, query }) =>
    circulation.listLoans(loanFilter.parse(query.get("status") ?? "active"), undefined, actor.id),
  );
  add("POST", "/api/me/loans/:id/renew", "member", async ({ actor, params }) =>
    circulation.renew(actor, params.id ?? ""),
  );
  add("GET", "/api/me/reservations", "member", async ({ actor, query }) =>
    circulation.listReservations(
      reservationFilter.parse(query.get("status") ?? "active"),
      actor.id,
    ),
  );
  add("POST", "/api/reservations", "member", async ({ actor, body }) =>
    circulation.reserve(actor, body),
  );
  add("DELETE", "/api/reservations/:id", "member", async ({ actor, params }) =>
    circulation.cancelReservation(actor, params.id ?? ""),
  );
  add("GET", "/api/me/messages", "member", async ({ actor }) => messages.list(actor));
  add("POST", "/api/me/messages", "member", async ({ actor, body }) => messages.send(actor, body));
  add("POST", "/api/me/messages/read", "member", async ({ actor }) => messages.markRead(actor));
  add("POST", "/api/me/devices", "member", async ({ actor, body }) =>
    people.registerDevice(actor, body),
  );
  add("DELETE", "/api/me/devices", "member", async ({ actor, body }) =>
    people.unregisterDevice(actor, body),
  );

  // 사서
  add("GET", "/api/admin/stats", "librarian", async () => lib.stats());
  add("POST", "/api/admin/checkout", "librarian", async ({ body }) => circulation.checkout(body));
  add("POST", "/api/admin/checkin", "librarian", async ({ body }) => circulation.checkin(body));
  add("GET", "/api/admin/loans", "librarian", async ({ query }) =>
    circulation.listLoans(
      loanFilter.parse(query.get("status") ?? "active"),
      query.get("q") ?? undefined,
      query.get("patronId") ?? undefined,
    ),
  );
  add("POST", "/api/admin/loans/:id/renew", "librarian", async ({ actor, params }) =>
    circulation.renew(actor, params.id ?? ""),
  );
  add("GET", "/api/admin/reservations", "librarian", async ({ query }) =>
    circulation.listReservations(reservationFilter.parse(query.get("status") ?? "active")),
  );
  add("DELETE", "/api/admin/reservations/:id", "librarian", async ({ actor, params }) =>
    circulation.cancelReservation(actor, params.id ?? ""),
  );
  add("GET", "/api/admin/patrons", "librarian", async ({ query }) =>
    people.listPatrons(query.get("q") ?? undefined),
  );
  add("GET", "/api/admin/patrons/:id", "librarian", async ({ params }) =>
    people.getPatron(params.id ?? ""),
  );
  add("POST", "/api/admin/patrons/:id/lift", "librarian", async ({ params }) =>
    people.liftSuspension(params.id ?? ""),
  );
  add("GET", "/api/admin/catalog", "librarian", async ({ query }) =>
    lib.catalogSearch(query.get("q") ?? "", z.catch(kindSchema, "book").parse(query.get("kind"))),
  );
  add("POST", "/api/admin/books", "librarian", async ({ body }) => books.addBook(body));
  add("POST", "/api/admin/books/:id/copies", "librarian", async ({ params, body }) =>
    books.addCopies(
      params.id ?? "",
      // 몇 권을 더할지(쿼리 글자도 받게 coerce)
      parseInput(z.object({ count: z.coerce.number() }), body).count,
    ),
  );
  add("PUT", "/api/admin/books/:id/cover", "librarian", async ({ params, body }) => {
    // 표지 주소는 https·서버 업로드 경로·데모의 data: 그림만(위험한 주소 차단)
    const data = parseInput(
      z.object({
        coverUrl: z
          .string()
          .check(
            z.regex(
              /^(https:\/\/|\/uploads\/|data:image\/(png|jpeg|webp);base64,)/,
              "표지 주소 형식이 맞지 않습니다.",
            ),
          ),
        coverCredit: z._default(z.nullable(z.string()), null),
      }),
      body,
    );
    return books.setCover(params.id ?? "", data.coverUrl, data.coverCredit);
  });
  add("PATCH", "/api/admin/copies/:id", "librarian", async ({ params, body }) =>
    books.updateCopy(params.id ?? "", body),
  );
  add("GET", "/api/admin/threads", "librarian", async () => messages.threads());
  add("GET", "/api/admin/threads/:patronId/messages", "librarian", async ({ actor, params }) =>
    messages.list(actor, params.patronId),
  );
  add(
    "POST",
    "/api/admin/threads/:patronId/messages",
    "librarian",
    async ({ actor, params, body }) => messages.send(actor, body, params.patronId),
  );
  add("POST", "/api/admin/threads/:patronId/read", "librarian", async ({ actor, params }) =>
    messages.markRead(actor, params.patronId),
  );
  add("POST", "/api/admin/feed", "librarian", async ({ body }) =>
    books.postNotice(parseInput(noticeSchema, body)),
  );
  add("DELETE", "/api/admin/feed/:id", "librarian", async ({ params }) => {
    await books.deleteNotice(params.id ?? "");
    return { ok: true };
  });

  // Authorization 머리글 "Bearer 토큰"에서 토큰을 꺼내 확인합니다. 틀리면 null(로그인하지 않은 사람)
  async function authenticate(header: string | null | undefined): Promise<Actor | null> {
    const token = header?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return null;
    const claims = await lib.ctx.tokens.verify(token);
    return claims ? { id: claims.sub, role: claims.role, name: claims.name } : null;
  }

  // 요청 하나를 처리합니다: 경로가 맞는 첫 항목을 찾아 실행하고, 오류는 errorResponse로 바꿉니다.
  async function handle(req: ApiRequest): Promise<ApiResponse> {
    const method = req.method.toUpperCase();
    let pathMatched = false;
    for (const route of routes) {
      const match = route.pattern.exec(req.path);
      if (!match) continue;
      // 경로는 맞았는지 기억해, 방식(GET·POST)만 틀린 경우와 없는 주소를 구별합니다.
      pathMatched = true;
      if (route.method !== method) continue;
      const params: Record<string, string> = {};
      route.keys.forEach((key, i) => {
        // 주소에 인코딩된 글자(%20 등)를 되돌립니다.
        params[key] = decodeURIComponent(match[i + 1] ?? "");
      });
      try {
        const actor = await authenticate(req.authorization);
        const result = await route.run({ params, query: req.query, body: req.body ?? {}, actor });
        // 새로 만든 요청이면 201 Created
        const created = method === "POST" && /\/(books|reservations|messages|feed)$/.test(req.path);
        return { status: created ? 201 : 200, body: result };
      } catch (error) {
        return errorResponse(error);
      }
    }
    return errorResponse(
      new DomainError(
        pathMatched ? "bad_request" : "not_found",
        pathMatched ? "지원하지 않는 요청 방식입니다." : "없는 주소입니다.",
      ),
    );
  }

  return { handle, authenticate };
}

// 오류를 응답으로: 업무 오류는 그 상태 코드·문구, 그 밖의 예상하지 못한 오류는 500과 일반 문구(내부 정보를 밖에 보이지 않음)
export function errorResponse(error: unknown): ApiResponse {
  if (error instanceof DomainError) {
    return {
      status: error.status,
      body: {
        error: {
          code: error.code,
          message: error.message,
          // 칸별 오류가 있을 때만 fields를 넣습니다.
          ...(error.fields ? { fields: error.fields } : {}),
        },
      },
    };
  }
  console.error("[api] 처리하지 못한 오류", error);
  return {
    status: 500,
    body: { error: { code: "internal", message: "잠시 후 다시 시도해 주세요." } },
  };
}

export type Router = ReturnType<typeof createRouter>;

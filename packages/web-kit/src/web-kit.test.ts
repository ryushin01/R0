import type { Session } from "@r0/domain";
import { describe, expect, it, vi } from "vitest";

import { ApiError, createApi, searchParams } from "./api.ts";
import { probeServer } from "./backend.ts";
import { createSessionStore } from "./session.ts";

const session: Session = {
  token: "t",
  expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  user: { id: "patron-01", name: "이하늘", role: "patron", cardNo: "20260001" },
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("검색 조건 → 주소", () => {
  it("기본값은 빼고, 분류는 여러 번 적는다", () => {
    expect(
      searchParams({
        q: "한강",
        kdc: ["800", "900"],
        available: true,
        sort: "relevance",
        page: 1,
      }).toString(),
    ).toBe("q=%ED%95%9C%EA%B0%95&kdc=800&kdc=900&available=1");
  });
});

describe("로그인 저장", () => {
  it("저장한 세션을 다시 읽고, 형식이 틀리거나 만료되면 버린다", () => {
    const store = createSessionStore("k", window.localStorage);
    store.set(session);
    expect(createSessionStore("k", window.localStorage).get()?.user.name).toBe("이하늘");
    window.localStorage.setItem(
      "k2",
      JSON.stringify({ ...session, expiresAt: "2000-01-01T00:00:00Z" }),
    );
    expect(createSessionStore("k2", window.localStorage).get()).toBeNull();
    window.localStorage.setItem("k3", "{broken");
    expect(createSessionStore("k3", window.localStorage).get()).toBeNull();
  });
});

describe("API 클라이언트", () => {
  it("오류 응답을 칸별 메시지가 있는 ApiError로 바꾼다", async () => {
    const store = createSessionStore("a", window.localStorage);
    const api = createApi("/api", store, () =>
      Promise.resolve(
        json(400, {
          error: {
            code: "bad_request",
            message: "시작 연도가 끝 연도보다 늦습니다.",
            fields: { yearFrom: "늦음" },
          },
        }),
      ),
    );
    const error = await api.search({ yearFrom: 2020, yearTo: 2000 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, fields: { yearFrom: "늦음" } });
  });

  it("401이면 저장한 로그인을 지운다", async () => {
    const store = createSessionStore("b", window.localStorage);
    store.set(session);
    const api = createApi("/api", store, () =>
      Promise.resolve(
        json(401, { error: { code: "unauthorized", message: "로그인이 필요합니다." } }),
      ),
    );
    await expect(api.me()).rejects.toThrow("로그인이 필요합니다.");
    expect(store.get()).toBeNull();
  });

  it("응답 형식이 계약과 다르면 화면에 넘기지 않는다", async () => {
    const api = createApi("/api", createSessionStore("c", window.localStorage), () =>
      Promise.resolve(json(200, { items: "nope" })),
    );
    await expect(api.feed()).rejects.toMatchObject({ code: "invalid_response" });
  });

  it("로그인 토큰과 JSON 본문을 실어 보내고, 서버 오류는 다시 보내지 않는다", async () => {
    const store = createSessionStore("e", window.localStorage);
    store.set(session);
    const bodies: unknown[] = [];
    const fetcher = vi.fn<typeof fetch>(async (input) => {
      if (input instanceof Request) bodies.push(await input.json());
      return json(500, { error: { code: "internal", message: "잠시 문제가 있습니다." } });
    });
    const api = createApi("http://localhost/api", store, fetcher);
    await expect(api.reserve("book-1")).rejects.toMatchObject({ status: 500, code: "internal" });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const sent = fetcher.mock.calls[0]?.[0];
    if (!(sent instanceof Request)) throw new Error("Request가 아닙니다");
    expect(sent.method).toBe("POST");
    expect(sent.url).toBe("http://localhost/api/reservations");
    expect(sent.headers.get("authorization")).toBe("Bearer t");
    expect(sent.headers.get("content-type")).toContain("application/json");
    expect(bodies).toEqual([{ bookId: "book-1" }]);
  });

  it("로그인이 없으면 토큰 머리글을 붙이지 않고 검색 조건을 주소에 담는다", async () => {
    const fetcher = vi.fn<typeof fetch>(() => Promise.resolve(json(200, [])));
    const api = createApi(
      "http://localhost/api",
      createSessionStore("f", window.localStorage),
      fetcher,
    );
    await api.myLoans("returned");
    const sent = fetcher.mock.calls[0]?.[0];
    if (!(sent instanceof Request)) throw new Error("Request가 아닙니다");
    expect(sent.url).toBe("http://localhost/api/me/loans?status=returned");
    expect(sent.headers.has("authorization")).toBe(false);
  });

  it("네트워크가 끊기면 안내 문구로 알려 준다", async () => {
    const api = createApi("/api", createSessionStore("d", window.localStorage), () =>
      Promise.reject(new TypeError("Failed to fetch")),
    );
    await expect(api.feed()).rejects.toMatchObject({ code: "network" });
  });
});

describe("서버 확인", () => {
  it("서버가 답하지 않거나 오류면 false(데모로 대신할 신호)", async () => {
    expect(
      await probeServer(
        "http://x",
        50,
        vi.fn<typeof fetch>(() => Promise.reject(new Error("down"))),
      ),
    ).toBe(false);
    expect(
      await probeServer(
        "http://x",
        50,
        vi.fn<typeof fetch>(() => Promise.resolve(new Response("", { status: 503 }))),
      ),
    ).toBe(false);
    expect(
      await probeServer(
        "http://x",
        50,
        vi.fn<typeof fetch>(() => Promise.resolve(json(200, { ok: true }))),
      ),
    ).toBe(true);
    // 제한 시간 안에 답하지 않으면 false
    expect(
      await probeServer(
        "http://x",
        20,
        vi.fn<typeof fetch>(() => new Promise<Response>(() => undefined)),
      ),
    ).toBe(false);
  });
});

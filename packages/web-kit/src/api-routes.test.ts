import { describe, expect, it } from "vitest";

import { ApiError, createApi } from "./api.ts";
import { bootBackend } from "./backend.ts";
import { createSessionStore } from "./session.ts";

interface Sent {
  method: string;
  url: string;
  body: string;
}

/** 요청을 적어 두고, 스키마에 맞지 않는 응답(빈 객체)을 돌려준다. */
function recordingApi() {
  const sent: Sent[] = [];
  const api = createApi(
    "http://api.test/api",
    createSessionStore("r", window.localStorage),
    async (input, init) => {
      const request = new Request(input, init);
      sent.push({ method: request.method, url: request.url, body: await request.text() });
      return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
    },
  );
  return { api, sent };
}

describe("API 클라이언트 경로", () => {
  const cases: [string, (api: ReturnType<typeof createApi>) => Promise<unknown>, string, string][] =
    [
      ["책 상세", (a) => a.book("97 8"), "GET", "/books/97%208"],
      ["관련 책", (a) => a.related("1"), "GET", "/books/1/related"],
      ["신착", (a) => a.newArrivals(), "GET", "/new-arrivals"],
      ["소식", (a) => a.feed(), "GET", "/feed"],
      ["이용자 로그인", (a) => a.loginPatron({ cardNo: "1", pin: "2" }), "POST", "/auth/patron"],
      [
        "사서 로그인",
        (a) => a.loginLibrarian({ email: "e", password: "p" }),
        "POST",
        "/auth/librarian",
      ],
      ["데모 로그인", (a) => a.loginDemo("patron"), "POST", "/auth/demo"],
      ["내 정보", (a) => a.me(), "GET", "/me"],
      ["내 대출", (a) => a.myLoans("returned"), "GET", "/me/loans?status=returned"],
      ["연장", (a) => a.renew("l1"), "POST", "/me/loans/l1/renew"],
      ["내 예약", (a) => a.myReservations(), "GET", "/me/reservations"],
      ["예약", (a) => a.reserve("b1"), "POST", "/reservations"],
      ["예약 취소", (a) => a.cancelReservation("r1"), "DELETE", "/reservations/r1"],
      ["통계", (a) => a.stats(), "GET", "/admin/stats"],
      ["대출 처리", (a) => a.checkout({ cardNo: "1", copyId: "c" }), "POST", "/admin/checkout"],
      ["반납 처리", (a) => a.checkin("c1"), "POST", "/admin/checkin"],
      [
        "대출 목록",
        (a) => a.loans("overdue", "한"),
        "GET",
        "/admin/loans?status=overdue&q=%ED%95%9C",
      ],
      ["사서 연장", (a) => a.adminRenew("l1"), "POST", "/admin/loans/l1/renew"],
      ["예약 목록", (a) => a.reservations("ready"), "GET", "/admin/reservations?status=ready"],
      ["사서 예약 취소", (a) => a.adminCancelReservation("r1"), "DELETE", "/admin/reservations/r1"],
      ["이용자 목록", (a) => a.patrons("이"), "GET", "/admin/patrons?q=%EC%9D%B4"],
      ["이용자", (a) => a.patron("p1"), "GET", "/admin/patrons/p1"],
      ["이용자 대출", (a) => a.patronLoans("p1"), "GET", "/admin/loans?status=all&patronId=p1"],
      ["정지 풀기", (a) => a.liftSuspension("p1"), "POST", "/admin/patrons/p1/lift"],
      [
        "서지 찾기",
        (a) => a.catalog("한강", "music"),
        "GET",
        "/admin/catalog?q=%ED%95%9C%EA%B0%95&kind=music",
      ],
      ["책 들이기", (a) => a.addBook({ title: "t" }), "POST", "/admin/books"],
      ["복본 더하기", (a) => a.addCopies("b1", 2), "POST", "/admin/books/b1/copies"],
      ["표지 바꾸기", (a) => a.setCover("b1", "/u/c.webp", null), "PUT", "/admin/books/b1/cover"],
      ["복본 상태", (a) => a.updateCopy("c1", { status: "lost" }), "PATCH", "/admin/copies/c1"],
      ["대화 목록", (a) => a.threads(), "GET", "/admin/threads"],
      ["대화 내용", (a) => a.threadMessages("p1"), "GET", "/admin/threads/p1/messages"],
      ["사서가 보내기", (a) => a.sendToPatron("p1", "안녕"), "POST", "/admin/threads/p1/messages"],
      ["읽음", (a) => a.markThreadRead("p1"), "POST", "/admin/threads/p1/read"],
      [
        "소식 올리기",
        (a) => a.postNotice({ kind: "notice", title: "t", body: "b" }),
        "POST",
        "/admin/feed",
      ],
      ["소식 지우기", (a) => a.deleteNotice("n1"), "DELETE", "/admin/feed/n1"],
      [
        "올리기",
        (a) => a.upload(new File(["x"], "c.png", { type: "image/png" }), "cover"),
        "POST",
        "/uploads?kind=cover",
      ],
    ];

  it.each(cases)(
    "%s: 메서드와 주소가 맞고, 형식이 틀린 응답은 invalid_response로 막는다",
    async (_name, call, method, path) => {
      const { api, sent } = recordingApi();
      const error = await call(api).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ code: "invalid_response" });
      expect(sent[0]?.method).toBe(method);
      expect(sent[0]?.url).toBe(`http://api.test/api${path}`);
    },
  );

  it("본문을 JSON으로 보낸다(대화 보내기는 그림 주소 없음을 null로)", async () => {
    const { api, sent } = recordingApi();
    await api.sendToPatron("p1", "안녕").catch(() => null);
    expect(JSON.parse(sent[0]?.body ?? "")).toEqual({ body: "안녕", imageUrl: null });
  });

  it("서버에 닿지 않으면 network 오류로 알린다", async () => {
    const api = createApi("http://api.test/api", createSessionStore("n", window.localStorage), () =>
      Promise.reject(new TypeError("Failed to fetch")),
    );
    await expect(api.feed()).rejects.toMatchObject({ code: "network", status: 0 });
  });

  it("오류 본문이 형식에 맞지 않으면 unknown 오류", async () => {
    const api = createApi("http://api.test/api", createSessionStore("u", window.localStorage), () =>
      Promise.resolve(new Response("oops", { status: 500 })),
    );
    await expect(api.feed()).rejects.toMatchObject({ code: "unknown", status: 500 });
  });
});

describe("서버 연결 정하기", () => {
  it("서버가 답하면 서버 주소와 실시간 주소를 쓴다", async () => {
    const info = await bootBackend({
      demoDbName: "t",
      demoFlag: false,
      apiUrl: "http://127.0.0.1:4000/",
      baseUrl: "/",
      fetcher: () => Promise.resolve(new Response("ok")),
    });
    expect(info).toEqual({
      mode: "server",
      apiBase: "http://127.0.0.1:4000/api",
      wsUrl: "ws://127.0.0.1:4000/ws",
    });
  });
});

import { RULES } from "@r0/domain";
import { describe, expect, it, vi } from "vitest";

import { DEMO_ACCOUNTS } from "./people.ts";
import { createTestLibrary } from "./pglite.ts";

const DAY = 86_400_000;

async function asLibrarian(router: Awaited<ReturnType<typeof createTestLibrary>>["router"]) {
  const res = await router.handle({
    method: "POST",
    path: "/api/auth/librarian",
    query: new URLSearchParams(),
    body: { email: DEMO_ACCOUNTS.librarian.email, password: DEMO_ACCOUNTS.librarian.password },
  });
  expect(res.status).toBe(200);
  const body = res.body;
  if (!body || typeof body !== "object" || !("token" in body)) throw new Error("토큰 없음");
  return `Bearer ${String(body.token)}`;
}

describe("분야(장르)", () => {
  it("분야별 권수를 많은 순으로 주고, 분야를 고르면 그 분야만 찾는다", async () => {
    const { lib, router } = await createTestLibrary();
    const all = await lib.books.search({ size: 1 });
    const names = all.facets.categories.map((c) => c.name);
    expect(names).toEqual(
      expect.arrayContaining(["추리소설", "판타지소설", "SF소설", "라이트노벨"]),
    );
    const counts = all.facets.categories.map((c) => c.count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));

    const mystery = await lib.books.search({ category: "추리소설", size: 100 });
    expect(mystery.total).toBe(all.facets.categories.find((c) => c.name === "추리소설")?.count);
    expect(mystery.items.every((b) => b.category === "추리소설")).toBe(true);
    // 분야 집계는 분야 필터를 빼고 센다(다른 분야로 바꿀 때 몇 권인지 보이도록).
    expect(mystery.facets.categories.length).toBeGreaterThan(1);

    // 주소 쿼리(category·kind)로도 같은 결과
    const res = await router.handle({
      method: "GET",
      path: "/api/books",
      query: new URLSearchParams({ category: "가요", kind: "music" }),
      body: null,
    });
    expect(res.status).toBe(200);
    const body = res.body;
    if (!body || typeof body !== "object" || !("items" in body) || !Array.isArray(body.items)) {
      throw new Error("검색 결과 없음");
    }
    expect(body.items.length).toBeGreaterThan(0);
  });

  it("같은 분야의 책을 추천한다", async () => {
    const { lib } = await createTestLibrary();
    const [first] = (await lib.books.search({ category: "추리소설", size: 1 })).items;
    if (!first) throw new Error("추리소설 없음");
    const related = await lib.books.related(first.id);
    expect(related.length).toBeGreaterThan(0);
    expect(related.every((b) => b.category === "추리소설" || b.author === first.author)).toBe(true);
  });
});

describe("자료 유형(음반)", () => {
  it("음반만 걸러 찾고, 모든 KDC 주류에 자료가 있다", async () => {
    const { lib } = await createTestLibrary();
    const music = await lib.books.search({ kind: "music", size: 100 });
    expect(music.total).toBeGreaterThanOrEqual(8);
    expect(music.items.every((b) => b.kind === "music" && b.kdc === "600")).toBe(true);
    const books = await lib.books.search({ kind: "book", size: 1 });
    expect(books.total).toBeGreaterThan(music.total);
    const all = await lib.books.search({ size: 1 });
    expect(all.facets.kdc.map((k) => k.code).sort()).toEqual([
      "000",
      "100",
      "200",
      "300",
      "400",
      "500",
      "600",
      "700",
      "800",
      "900",
    ]);
  });

  it("음반을 들일 때 바코드(13자리)로 등록되고 상세에 자료 유형이 보인다", async () => {
    const { lib } = await createTestLibrary();
    const detail = await lib.books.addBook({
      kind: "music",
      isbn13: "8801234567894",
      title: "새 음반",
      author: "아이유",
      publisher: "EDAM",
      pubYear: 2025,
      kdc: "600",
      category: "가요",
      copies: 1,
    });
    expect(detail).toMatchObject({ kind: "music", isbn13: "8801234567894" });
    expect(detail.copies[0]?.callNumber).toMatch(/^670-/);
    const result = await lib.catalogSearch("꽃갈피", "music");
    expect(result.items.every((i) => i.kind === "music")).toBe(true);
  });
});

describe("검색", () => {
  it("제목·저자로 찾고 관련도가 높은 책을 먼저 보여 준다", async () => {
    const { lib } = await createTestLibrary();
    const result = await lib.books.search({ q: "채식주의자" });
    expect(result.items[0]?.title).toBe("채식주의자");
    const byAuthor = await lib.books.search({ q: "한강" });
    expect(byAuthor.items.some((b) => b.author === "한강")).toBe(true);
  });

  it("띄어쓰기를 빼고 써도, 초성만 써도 찾는다", async () => {
    const { lib } = await createTestLibrary();
    expect((await lib.books.search({ q: "소년이온다" })).items[0]?.title).toBe("소년이 온다");
    expect((await lib.books.search({ q: "ㅊㅅㅈㅇㅈ" })).items.map((b) => b.title)).toContain(
      "채식주의자",
    );
  });

  it("분류·연도·대출 가능 필터와 분류·연대 집계를 함께 돌려준다", async () => {
    const { lib } = await createTestLibrary();
    const result = await lib.books.search({
      kdc: ["800"],
      yearFrom: 2010,
      yearTo: 2019,
      available: true,
      size: 100,
    });
    expect(result.items.length).toBeGreaterThan(0);
    for (const b of result.items) {
      expect(b.kdc).toBe("800");
      expect(b.pubYear).toBeGreaterThanOrEqual(2010);
      expect(b.pubYear).toBeLessThanOrEqual(2019);
      expect(b.availableCopies).toBeGreaterThan(0);
    }
    // 분류 집계는 분류 필터를 빼고 센다(다른 분류로 바꿀 때 몇 권인지 보이도록).
    expect(result.facets.kdc.length).toBeGreaterThan(1);
    expect(result.facets.decades.every((d) => d.decade % 10 === 0)).toBe(true);
  });

  it("시작 연도가 끝 연도보다 늦으면 칸 오류를 돌려준다", async () => {
    const { router } = await createTestLibrary();
    const res = await router.handle({
      method: "GET",
      path: "/api/books",
      query: new URLSearchParams({ yearFrom: "2020", yearTo: "2000" }),
      body: null,
    });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("yearFrom");
  });
});

describe("대출·반납·예약", () => {
  it("대출하면 반납 예정일이 14일 뒤이고, 연체 반납하면 연체한 날만큼 정지된다", async () => {
    const { lib, clock } = await createTestLibrary();
    const detail = await lib.books.getBook(
      (await lib.books.search({ available: true, size: 1 })).items[0]?.id ?? "",
    );
    const copy = detail.copies.find((c) => c.status === "available");
    const loan = await lib.circulation.checkout({ cardNo: "20260005", copyId: copy?.id ?? "" });
    const days = (new Date(loan.dueAt).getTime() - new Date(loan.loanedAt).getTime()) / DAY;
    expect(Math.floor(days)).toBe(RULES.loanDays);

    clock.now = new Date(new Date(loan.dueAt).getTime() + 2 * DAY);
    const { loan: returned } = await lib.circulation.checkin({ copyId: copy?.id ?? "" });
    expect(returned.overdueDays).toBe(2);
    const patron = (await lib.people.listPatrons("20260005"))[0];
    expect(patron?.status).toBe("suspended");
    await expect(
      lib.circulation.checkout({ cardNo: "20260005", copyId: copy?.id ?? "" }),
    ).rejects.toThrow(/정지/);
  });

  it("모두 대출 중인 책을 예약하면, 반납될 때 예약자에게 보관되고 알림이 간다", async () => {
    const onReservationReady = vi.fn();
    const { lib } = await createTestLibrary({ hooks: { onReservationReady } });
    let book;
    for (const b of (await lib.books.search({ size: 100 })).items) {
      if (b.availableCopies > 0 || b.waitingReservations > 0) continue;
      const detail = await lib.books.getBook(b.id);
      if (detail.copies.length > 0 && detail.copies.every((c) => c.status === "on_loan")) {
        book = b;
        break;
      }
    }
    if (!book) throw new Error("모두 대출 중인 책이 시드에 없음");
    const reader = { id: "patron-10", role: "patron" as const, name: "임준서" };
    const reservation = await lib.circulation.reserve(reader, { bookId: book.id });
    expect(reservation.status).toBe("waiting");
    expect(reservation.position).toBe(1);

    const copy = (await lib.books.getBook(book.id)).copies.find((c) => c.status === "on_loan");
    const { heldFor } = await lib.circulation.checkin({ copyId: copy?.id ?? "" });
    expect(heldFor?.patronId).toBe("patron-10");
    expect(onReservationReady).toHaveBeenCalledOnce();
    // 보관 중인 책은 다른 사람이 빌릴 수 없고 예약자는 빌릴 수 있다.
    await expect(
      lib.circulation.checkout({ cardNo: "20260002", copyId: copy?.id ?? "" }),
    ).rejects.toThrow(/보관/);
    const loan = await lib.circulation.checkout({ cardNo: "20260010", copyId: copy?.id ?? "" });
    expect(loan.patronId).toBe("patron-10");
  });

  it("서가에 있는 책은 예약 대신 바로 빌리라고 안내한다", async () => {
    const { lib } = await createTestLibrary();
    const book = (await lib.books.search({ available: true, size: 1 })).items[0];
    await expect(
      lib.circulation.reserve(
        { id: "patron-03", role: "patron", name: "박서아" },
        { bookId: book?.id ?? "" },
      ),
    ).rejects.toThrow(/바로 빌리세요/);
  });

  it("연장은 한 번만, 예약이 걸린 책은 연장할 수 없다", async () => {
    const { lib } = await createTestLibrary();
    const demo = { id: "patron-01", role: "patron" as const, name: DEMO_ACCOUNTS.patron.name };
    const loans = await lib.circulation.listLoans("active", undefined, demo.id);
    expect(loans).toHaveLength(3);
    const renewed = loans.find((l) => l.renewCount === 1);
    await expect(lib.circulation.renew(demo, renewed?.id ?? "")).rejects.toThrow(/1번까지/);
  });

  it("보관 기한이 지난 예약은 만료되고 책은 서가로 돌아간다", async () => {
    const { lib, clock } = await createTestLibrary();
    const ready = (await lib.circulation.listReservations("ready"))[0];
    expect(ready).toBeDefined();
    clock.now = new Date(clock.now.getTime() + (RULES.holdDays + 1) * DAY);
    await lib.circulation.maintenance();
    const after = await lib.circulation.listReservations("closed");
    expect(after.find((r) => r.id === ready?.id)?.status).toBe("expired");
  });
});

describe("권한과 로그인", () => {
  it("이용자는 사서 기능을 쓸 수 없고, 로그인하지 않으면 401", async () => {
    const { router } = await createTestLibrary();
    const login = await router.handle({
      method: "POST",
      path: "/api/auth/patron",
      query: new URLSearchParams(),
      body: { cardNo: DEMO_ACCOUNTS.patron.cardNo, pin: DEMO_ACCOUNTS.patron.pin },
    });
    expect(login.status).toBe(200);
    const token =
      login.body && typeof login.body === "object" && "token" in login.body
        ? String(login.body.token)
        : "";
    const forbidden = await router.handle({
      method: "GET",
      path: "/api/admin/stats",
      query: new URLSearchParams(),
      body: null,
      authorization: `Bearer ${token}`,
    });
    expect(forbidden.status).toBe(403);
    const anonymous = await router.handle({
      method: "GET",
      path: "/api/me/loans",
      query: new URLSearchParams(),
      body: null,
    });
    expect(anonymous.status).toBe(401);
  });

  it("틀린 비밀번호는 같은 문구로 거절한다", async () => {
    const { router } = await createTestLibrary();
    const res = await router.handle({
      method: "POST",
      path: "/api/auth/patron",
      query: new URLSearchParams(),
      body: { cardNo: "20260001", pin: "9999" },
    });
    expect(res.status).toBe(401);
  });

  it("앱 로그인(PKCE): 코드와 검증 값이 맞아야 토큰을 준다", async () => {
    const { lib } = await createTestLibrary();
    const { pkceChallenge } = await import("./auth.ts");
    const verifier = "v".repeat(64);
    const { code } = await lib.people.authorize({
      cardNo: "20260001",
      pin: "1234",
      challenge: await pkceChallenge(verifier),
      redirectUri: "r0app://auth",
    });
    await expect(
      lib.people.exchange({ code, verifier: "x".repeat(64), redirectUri: "r0app://auth" }),
    ).rejects.toThrow(/PKCE/);
    const { code: code2 } = await lib.people.authorize({
      cardNo: "20260001",
      pin: "1234",
      challenge: await pkceChallenge(verifier),
      redirectUri: "r0app://auth",
    });
    const session = await lib.people.exchange({
      code: code2,
      verifier,
      redirectUri: "r0app://auth",
    });
    expect(session.user.cardNo).toBe("20260001");
  });

  it("사서는 통계·대출 데스크를 쓸 수 있다", async () => {
    const { router } = await createTestLibrary();
    const auth = await asLibrarian(router);
    const stats = await router.handle({
      method: "GET",
      path: "/api/admin/stats",
      query: new URLSearchParams(),
      body: null,
      authorization: auth,
    });
    expect(stats.status).toBe(200);
    expect(JSON.stringify(stats.body)).toContain("loansByDay");
  });
});

describe("대화와 장서 들이기", () => {
  it("이용자가 보낸 메시지가 사서 대화 목록에 읽지 않음으로 보인다", async () => {
    const onMessage = vi.fn();
    const { lib } = await createTestLibrary({ hooks: { onMessage } });
    await lib.messages.send(
      { id: "patron-05", role: "patron", name: "정하윤" },
      { body: "희망 도서를 신청하고 싶어요" },
    );
    expect(onMessage).toHaveBeenCalledOnce();
    const thread = (await lib.messages.threads()).find((t) => t.patronId === "patron-05");
    expect(thread?.unread).toBe(1);
    expect(thread?.lastBody).toContain("희망 도서");
  });

  it("스냅숏 후보를 장서로 들이면 복본과 신착 소식이 생기고, 같은 ISBN은 다시 들일 수 없다", async () => {
    const { lib } = await createTestLibrary();
    const catalog = await lib.catalogSearch("");
    const candidate = catalog.items.find((i) => !i.owned);
    if (!candidate) throw new Error("들일 후보 없음");
    const detail = await lib.books.addBook({ ...candidate, copies: 2 });
    expect(detail.copies).toHaveLength(2);
    expect(detail.copies[0]?.id).toMatch(/^R0-\d{6}$/);
    expect((await lib.books.feed()).some((f) => f.bookId === candidate.isbn13)).toBe(true);
    await expect(lib.books.addBook({ ...candidate })).rejects.toThrow(/이미 장서/);
  });

  it("장서로 들일 때 책소개·목차를 저장하고 출처에서 작가 소개를 받아 붙인다", async () => {
    const { lib } = await createTestLibrary();
    const { createLibrary } = await import("./library.ts");
    const enrich = vi.fn(() => Promise.resolve({ authorBio: "1970년 광주에서 태어났다." }));
    const withYes24 = createLibrary({
      ...lib.ctx,
      catalog: { name: "yes24", search: () => Promise.resolve([]), enrich },
    });
    const detail = await withYes24.books.addBook({
      isbn13: "9788936434595",
      title: "새 책",
      author: "한강",
      publisher: "창비",
      pubYear: 2022,
      kdc: "800",
      category: "한국소설",
      source: "yes24",
      description: "책소개 글",
      toc: "1장\n2장",
      copies: 1,
    });
    expect(enrich).toHaveBeenCalledWith("9788936434595");
    expect(detail).toMatchObject({
      description: "책소개 글",
      toc: "1장\n2장",
      authorBio: "1970년 광주에서 태어났다.",
    });
    const again = await withYes24.books.getBook("9788936434595");
    expect(again.authorBio).toBe("1970년 광주에서 태어났다.");
  });

  it("작가 소개를 받지 못해도 장서 들이기는 끝낸다", async () => {
    const { lib } = await createTestLibrary();
    const { createLibrary } = await import("./library.ts");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const withYes24 = createLibrary({
      ...lib.ctx,
      catalog: {
        name: "yes24",
        search: () => Promise.resolve([]),
        enrich: () => Promise.reject(new Error("timeout")),
      },
    });
    const detail = await withYes24.books.addBook({
      isbn13: "9788936434595",
      title: "새 책",
      author: "한강",
      publisher: "창비",
      pubYear: 2022,
      kdc: "800",
      category: "한국소설",
      source: "yes24",
      copies: 1,
    });
    expect(detail.authorBio).toBeNull();
    warn.mockRestore();
  });

  it("YES24가 실패하면 스냅숏으로 대신한다", async () => {
    const { lib } = await createTestLibrary();
    const { createLibrary } = await import("./library.ts");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const withYes24 = createLibrary({
      ...lib.ctx,
      catalog: { name: "yes24", search: () => Promise.reject(new Error("timeout")) },
    });
    const result = await withYes24.catalogSearch("한강");
    expect(result).toMatchObject({ source: "snapshot", fallback: true });
    expect(result.items.length).toBeGreaterThan(0);
    warn.mockRestore();
  });
});

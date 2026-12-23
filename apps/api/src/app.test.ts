import { generateKeyPairSync } from "node:crypto";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { pkceChallenge } from "@r0/core";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";

import { buildApp } from "./app.ts";
import { readEnv } from "./env.ts";
import { cleanAuthor, cleanText, kdcFromYes24 } from "./yes24.ts";

const apps: { close(): Promise<unknown> }[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((a) => a.close()));
});

/** 가짜 fetch가 받은 요청. ky는 Request를 넘긴다. */
function sentRequest(fetcher: { mock: { calls: Parameters<typeof fetch>[] } }, index = 0): Request {
  const input = fetcher.mock.calls[index]?.[0];
  if (!(input instanceof Request)) throw new Error("Request가 아닙니다");
  return input;
}

async function start(extra: Record<string, string> = {}, fetcher?: typeof fetch) {
  const uploads = await mkdtemp(path.join(tmpdir(), "r0-uploads-"));
  const env = readEnv({ R0_DEMO: "1", JWT_SECRET: "x".repeat(40), UPLOAD_DIR: uploads, ...extra });
  const built = await buildApp({ env, ...(fetcher ? { fetcher } : {}) });
  apps.push(built.app);
  return built;
}

async function login(app: Awaited<ReturnType<typeof start>>["app"], role: "patron" | "librarian") {
  const res = await app.inject({ method: "POST", url: "/api/auth/demo", payload: { role } });
  expect(res.statusCode).toBe(200);
  return res.json<{ token: string }>().token;
}

describe("API 서버", () => {
  it("DATABASE_URL에 닿지 않으면 PGlite로 대신하고 상태에 알린다", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { app } = await start({
      DATABASE_URL: "postgres://r0:r0@127.0.0.1:9/r0",
      DB_TIMEOUT_MS: "300",
    });
    const status = await app.inject("/api/status");
    expect(status.json()).toMatchObject({
      db: "pglite",
      dbFallback: true,
      storage: "local",
      yes24: false,
    });
    const books = await app.inject("/api/books?q=한강");
    expect(books.statusCode).toBe(200);
    expect(books.json<{ total: number }>().total).toBeGreaterThan(0);
  });

  it("YES24가 시간 안에 답하지 않으면 스냅숏으로 장서 들이기 후보를 보여 준다", async () => {
    const fetcher = vi.fn<typeof fetch>(() => Promise.reject(new Error("timeout")));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { app } = await start({ YES24_API_KEY: "yk-test" }, fetcher);
    const token = await login(app, "librarian");
    const res = await app.inject({
      url: "/api/admin/catalog?q=김훈",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(fetcher).toHaveBeenCalled();
    expect(res.json()).toMatchObject({ source: "snapshot", fallback: true });
  });

  it("YES24 분류 이름을 KDC 주류로 옮긴다", () => {
    expect(kdcFromYes24("국내도서-소설/시/희곡")).toEqual({ kdc: "800", category: "소설/시/희곡" });
    expect(kdcFromYes24("국내도서-역사")).toEqual({ kdc: "900", category: "역사" });
    expect(kdcFromYes24("국내도서-알수없음")).toMatchObject({ kdc: "000" });
  });

  it("YES24 음반 분류를 KDC 600(음악)과 장르로 옮긴다", () => {
    expect(kdcFromYes24("음반-가요-발라드-발라드")).toEqual({ kdc: "600", category: "가요" });
    expect(kdcFromYes24("음반-클래식-협주곡")).toEqual({ kdc: "600", category: "클래식" });
  });

  it("음반 검색은 MUSIC 분류로 부르고 바코드가 있는 상품만 후보로 삼는다", async () => {
    const cd = {
      title: "아이유 - EP",
      author: "아이유",
      publisher: "EDAM",
      isbn13: "8804775455773",
      publishDate: "20250528",
      goodsSortNm: "음반-가요-발라드-발라드",
      pages: 0,
      cover: "https://image.yes24.com/goods/146827201/L",
      link: "https://www.yes24.com/product/goods/146827201",
    };
    const body = {
      success: true,
      data: { items: [cd, { ...cd, title: "굿즈", isbn13: "" }] },
    };
    const fetcher = vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body)));
    const { app } = await start({ YES24_API_KEY: "yk-test" }, fetcher);
    const token = await login(app, "librarian");
    const res = await app.inject({
      url: "/api/admin/catalog?q=아이유&kind=music",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(sentRequest(fetcher).url).toContain("category=MUSIC");
    expect(res.json<{ items: unknown[] }>().items).toHaveLength(1);
    expect(res.json()).toMatchObject({
      source: "yes24",
      items: [
        { kind: "music", isbn13: "8804775455773", kdc: "600", category: "가요", pages: null },
      ],
    });
  });

  it("저자 칸에서 역할 표시를 걷어 낸다", () => {
    expect(cleanAuthor("한강 저")).toBe("한강");
    expect(cleanAuthor("홍길동 저, 데보라 스미스 역, 김아무개 그림")).toBe("홍길동, 데보라 스미스");
  });

  it("YES24 검색 결과를 장서 들이기 후보로 바꾸고 ISBN 없는 묶음 상품은 건너뛴다", async () => {
    const item = {
      title: "채식주의자",
      author: "한강 저",
      publisher: "창비",
      isbn13: "9788936434595",
      publishDate: "20220328",
      goodsSortNm: "국내도서-소설/시/희곡",
      pages: 276,
      cover: "https://image.yes24.com/goods/108422348/L",
      link: "https://www.yes24.com/product/goods/108422348",
      contentDetail: {
        bookIntroduction: "부커상 수상작<br>한강의 장편\r\n\r\n\r\n\r\n끝",
        tableOfContents: "채식주의자\r\n몽고반점",
      },
    };
    const body = {
      success: true,
      message: "성공",
      errorCode: null,
      data: { items: [item, { ...item, title: "세트", isbn13: "" }] },
    };
    const fetcher = vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body)));
    const { app } = await start({ YES24_API_KEY: "yk-test" }, fetcher);
    const token = await login(app, "librarian");
    const res = await app.inject({
      url: "/api/admin/catalog?q=채식주의자",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(sentRequest(fetcher).headers.get("X-Api-Key")).toBe("yk-test");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(res.json()).toMatchObject({
      source: "yes24",
      fallback: false,
      items: [
        {
          isbn13: "9788936434595",
          author: "한강",
          pubYear: 2022,
          pages: 276,
          kdc: "800",
          coverCredit: "표지: YES24",
          description: "부커상 수상작\n한강의 장편\n\n끝",
          toc: "채식주의자\n몽고반점",
          source: "yes24",
        },
      ],
    });
    expect(res.json<{ items: unknown[] }>().items).toHaveLength(1);
  });

  it("글에서 태그와 빈 줄을 정리하고 길이를 제한한다", () => {
    expect(cleanText("<p>가</p>\r\n\r\n\r\n나  \n", 100)).toBe("가\n\n나");
    expect(cleanText("가나다라", 2)).toBe("가나");
    expect(cleanText("  ", 10)).toBeNull();
    expect(cleanText(null, 10)).toBeNull();
  });

  it("장서를 들일 때 YES24에서 작가 소개를 받아 책 상세에 보인다", async () => {
    const fetcher = vi.fn<typeof fetch>((input) => {
      const url = input instanceof Request ? input.url : String(input);
      return Promise.resolve(
        url.includes("/goods/author")
          ? Response.json({
              success: true,
              data: { data: { details: "1970년 광주에서 태어났다." } },
            })
          : Response.json({ success: true, data: { items: [] } }),
      );
    });
    const { app } = await start({ YES24_API_KEY: "yk-test" }, fetcher);
    const token = await login(app, "librarian");
    const res = await app.inject({
      method: "POST",
      url: "/api/admin/books",
      headers: { authorization: `Bearer ${token}` },
      payload: {
        isbn13: "9788936434595",
        title: "채식주의자",
        author: "한강",
        publisher: "창비",
        pubYear: 2022,
        kdc: "800",
        category: "소설/시/희곡",
        source: "yes24",
        description: "부커상 수상작",
        copies: 1,
      },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      description: "부커상 수상작",
      authorBio: "1970년 광주에서 태어났다.",
    });
    const detail = await app.inject("/api/books/9788936434595");
    expect(detail.json()).toMatchObject({ authorBio: "1970년 광주에서 태어났다." });
  });

  it("YES24가 제한 시간 안에 답하지 않거나 서버 오류면 다시 부르지 않고 스냅숏으로 대신한다", async () => {
    const hang = vi.fn<typeof fetch>(() => new Promise<Response>(() => undefined));
    const slow = await start({ YES24_API_KEY: "yk-test", YES24_TIMEOUT_MS: "100" }, hang);
    const token = await login(slow.app, "librarian");
    const res = await slow.app.inject({
      method: "GET",
      url: "/api/admin/catalog?q=%ED%95%9C%EA%B0%95",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.json()).toMatchObject({ source: "snapshot", fallback: true });
    expect(hang).toHaveBeenCalledTimes(1);

    const down = vi.fn<typeof fetch>(() => Promise.resolve(new Response("{}", { status: 503 })));
    const broken = await start({ YES24_API_KEY: "yk-test" }, down);
    const token2 = await login(broken.app, "librarian");
    const res2 = await broken.app.inject({
      method: "GET",
      url: "/api/admin/catalog?q=%ED%95%9C%EA%B0%95",
      headers: { authorization: `Bearer ${token2}` },
    });
    expect(res2.json()).toMatchObject({ source: "snapshot", fallback: true });
    expect(down).toHaveBeenCalledTimes(1);
  });

  it("YES24 키가 없으면 YES24를 부르지 않고 스냅숏을 쓴다", async () => {
    const fetcher = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({})));
    const { app } = await start({}, fetcher);
    const token = await login(app, "librarian");
    const res = await app.inject({
      method: "GET",
      url: "/api/admin/catalog?q=%ED%95%9C%EA%B0%95",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.json()).toMatchObject({ source: "snapshot" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("YES24가 결과 없음(404)으로 답하면 스냅숏으로 넘기지 않고 빈 목록을 보여 준다", async () => {
    const fetcher = vi.fn<typeof fetch>(() => Promise.resolve(new Response("{}", { status: 404 })));
    const { app } = await start({ YES24_API_KEY: "yk-test" }, fetcher);
    const token = await login(app, "librarian");
    const res = await app.inject({
      url: "/api/admin/catalog?q=zzzz없는책",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.json()).toMatchObject({ source: "yes24", fallback: false, items: [] });
  });

  it("사서가 표지를 올리면 sharp로 줄인 WebP를 저장한다", async () => {
    const { app } = await start();
    const token = await login(app, "librarian");
    const png = await sharp({
      create: { width: 1600, height: 2400, channels: 3, background: "#123456" },
    })
      .png()
      .toBuffer();
    const boundary = "----r0";
    const payload = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="c.png"\r\nContent-Type: image/png\r\n\r\n`,
      ),
      png,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);
    const res = await app.inject({
      method: "POST",
      url: "/api/uploads?kind=cover",
      payload,
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": `multipart/form-data; boundary=${boundary}`,
      },
    });
    expect(res.statusCode).toBe(201);
    const url = res.json<{ url: string }>().url;
    expect(url).toMatch(/^\/uploads\/cover\/.+\.webp$/);
    const file = await app.inject(url);
    expect(file.statusCode).toBe(200);
    const meta = await sharp(file.rawPayload).metadata();
    expect(meta).toMatchObject({ format: "webp", width: 600 });
  });

  it("앱 로그인 화면: 맞게 로그인하면 코드와 함께 앱으로 돌려보내고, 코드를 PKCE로 토큰으로 바꾼다", async () => {
    const { app } = await start();
    const verifier = "a".repeat(64);
    const challenge = await pkceChallenge(verifier);
    const query = new URLSearchParams({
      redirect_uri: "r0app://auth",
      code_challenge: challenge,
      code_challenge_method: "S256",
      state: "s1",
    });
    const pageRes = await app.inject(`/oauth/authorize?${query}`);
    expect(pageRes.statusCode).toBe(200);
    expect(pageRes.body).toContain('<label for="cardNo">');

    const wrong = await app.inject({
      method: "POST",
      url: "/oauth/authorize",
      payload: { ...Object.fromEntries(query), cardNo: "20260001", pin: "0000" },
    });
    expect(wrong.statusCode).toBe(401);
    expect(wrong.body).toContain('role="alert"');

    const ok = await app.inject({
      method: "POST",
      url: "/oauth/authorize",
      payload: { ...Object.fromEntries(query), cardNo: "20260001", pin: "1234" },
    });
    expect(ok.statusCode).toBe(302);
    const location = new URL(ok.headers.location ?? "");
    expect(location.searchParams.get("state")).toBe("s1");
    const token = await app.inject({
      method: "POST",
      url: "/api/auth/token",
      payload: { code: location.searchParams.get("code"), verifier, redirectUri: "r0app://auth" },
    });
    expect(token.statusCode).toBe(200);
  });

  it("앱 로그인 화면도 비밀번호를 1분에 20번까지만 받는다(무차별 대입 방지)", async () => {
    const { app } = await start();
    const payload = {
      redirect_uri: "r0app://auth",
      code_challenge: "a".repeat(43),
      code_challenge_method: "S256",
      state: "s",
      cardNo: "20260001",
      pin: "0000",
    };
    const codes: number[] = [];
    for (let i = 0; i < 21; i += 1) {
      codes.push(
        (await app.inject({ method: "POST", url: "/oauth/authorize", payload })).statusCode,
      );
    }
    expect(codes.slice(0, 20).every((c) => c === 401)).toBe(true);
    expect(codes[20]).toBe(429);
  });

  it("WebSocket: 이용자가 보낸 메시지가 사서에게 실시간으로 간다", async () => {
    const { app } = await start();
    await app.listen({ port: 0, host: "127.0.0.1" });
    const address = app.server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    const patronToken = await login(app, "patron");
    const librarianToken = await login(app, "librarian");

    const open = (token: string) =>
      new Promise<WebSocket>((resolve, reject) => {
        const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?token=${token}`);
        ws.once("message", () => resolve(ws));
        ws.once("error", reject);
      });
    const librarian = await open(librarianToken);
    const patron = await open(patronToken);
    const received = new Promise<string>((resolve) =>
      librarian.on("message", (d) => resolve(String(d))),
    );
    patron.send(JSON.stringify({ type: "message.send", body: "실시간 테스트" }));
    expect(JSON.parse(await received)).toMatchObject({
      type: "message.new",
      message: { body: "실시간 테스트", sender: "patron" },
    });

    const errors = new Promise<string>((resolve) =>
      patron.once("message", (d) => resolve(String(d))),
    );
    patron.send("{broken");
    expect(JSON.parse(await errors)).toMatchObject({ type: "error" });
    librarian.close();
    patron.close();
  });

  it("토큰 없이 WebSocket에 붙으면 끊는다", async () => {
    const { app } = await start();
    await app.listen({ port: 0, host: "127.0.0.1" });
    const address = app.server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    const code = await new Promise<number>((resolve) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
      ws.on("close", (c) => resolve(c));
    });
    expect(code).toBe(4401);
  });
});

describe("예약 도착 알림", () => {
  it("푸시가 실패해도 메일과 예약 처리는 성공하고, 등록 해제된 기기만 지운다", async () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const fetcher = vi.fn<typeof fetch>(async (input) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.endsWith("/token")) {
        return Response.json({ access_token: "access", expires_in: 3600 });
      }
      if (!(input instanceof Request)) throw new Error("Request가 아닙니다");
      const body = await input.text();
      return body.includes("device-gone-1")
        ? Response.json({ error: { details: [{ errorCode: "UNREGISTERED" }] } }, { status: 404 })
        : Response.json({ error: { status: "UNAVAILABLE" } }, { status: 503 });
    });
    const { lib, handle } = await start(
      {
        FCM_PROJECT_ID: "r0-test",
        FCM_CLIENT_EMAIL: "push@r0-test.iam.gserviceaccount.com",
        FCM_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
      },
      fetcher,
    );
    const reader = { id: "patron-10", role: "patron" as const, name: "임준서" };
    await lib.people.registerDevice(reader, { token: "device-gone-1", platform: "android" });
    await lib.people.registerDevice(reader, { token: "device-live-1", platform: "ios" });

    // 모두 대출 중인 책을 예약하고 한 권을 반납합니다.
    let bookId = "";
    let copyId = "";
    for (const book of (await lib.books.search({ size: 100 })).items) {
      if (book.availableCopies > 0 || book.waitingReservations > 0) continue;
      const { copies } = await lib.books.getBook(book.id);
      if (copies.length === 0 || !copies.every((c) => c.status === "on_loan")) continue;
      bookId = book.id;
      copyId = copies[0]?.id ?? "";
      break;
    }
    await lib.circulation.reserve(reader, { bookId });
    const { heldFor } = await lib.circulation.checkin({ copyId });

    expect(heldFor?.patronId).toBe("patron-10");
    await vi.waitFor(async () => {
      expect(await lib.people.listDevices("patron-10")).toEqual([{ token: "device-live-1" }]);
      // 토큰 발급 1번 + 기기 2대
      expect(fetcher).toHaveBeenCalledTimes(3);
    });
    const { rows } = await handle.db.query("select status from reservations where patron_id = $1", [
      "patron-10",
    ]);
    expect(rows).toContainEqual({ status: "ready" });
  });
});

describe("기기 등록 삭제", () => {
  it("로그인한 본인이 HTTP로 자기 기기를 지운다", async () => {
    const { app, lib } = await start();
    const token = await login(app, "patron");
    const headers = { authorization: `Bearer ${token}` };
    const payload = { token: "device-token-1", platform: "android" };
    await app.inject({ method: "POST", url: "/api/me/devices", headers, payload });

    const res = await app.inject({ method: "DELETE", url: "/api/me/devices", headers, payload });

    expect(res.statusCode).toBe(200);
    const me = await app.inject({ url: "/api/me", headers });
    await expect(lib.people.listDevices(me.json<{ id: string }>().id)).resolves.toEqual([]);
  });
});

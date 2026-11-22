import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { pkceChallenge } from "@r0/core";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";

import { kdcFromAladin } from "./aladin.ts";
import { buildApp } from "./app.ts";
import { readEnv } from "./env.ts";

const apps: { close(): Promise<unknown> }[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((a) => a.close()));
});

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
      aladin: false,
    });
    const books = await app.inject("/api/books?q=한강");
    expect(books.statusCode).toBe(200);
    expect(books.json<{ total: number }>().total).toBeGreaterThan(0);
  });

  it("알라딘이 시간 안에 답하지 않으면 스냅숏으로 장서 들이기 후보를 보여 준다", async () => {
    const fetcher = vi.fn<typeof fetch>(() => Promise.reject(new Error("timeout")));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { app } = await start({ ALADIN_TTB_KEY: "ttb-test" }, fetcher);
    const token = await login(app, "librarian");
    const res = await app.inject({
      url: "/api/admin/catalog?q=김훈",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(fetcher).toHaveBeenCalled();
    expect(res.json()).toMatchObject({ source: "snapshot", fallback: true });
  });

  it("알라딘 분류 이름을 KDC 주류로 옮긴다", () => {
    expect(kdcFromAladin("국내도서>소설/시/희곡>한국소설")).toEqual({
      kdc: "800",
      category: "한국소설",
    });
    expect(kdcFromAladin("국내도서>역사>한국사")).toEqual({ kdc: "900", category: "한국사" });
    expect(kdcFromAladin("국내도서>알수없음")).toMatchObject({ kdc: "000" });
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

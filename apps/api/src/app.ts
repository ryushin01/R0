// [파일 설명] Fastify 앱 조립. 경로 처리는 @r0/core의 라우터 표를 그대로 쓰고(브라우저 데모와 같은 코드),
// 파일 업로드·WebSocket·앱 로그인 화면처럼 HTTP 서버에만 있는 일을 여기서 더합니다.
import { randomBytes, randomUUID } from "node:crypto";
import path from "node:path";

import cors from "@fastify/cors";
import formbody from "@fastify/formbody";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import websocket from "@fastify/websocket";
import {
  createLibrary,
  createRouter,
  createTokenIssuer,
  DomainError,
  errorResponse,
  type Library,
} from "@r0/core";
import Fastify from "fastify";

import { type DbHandle, openDb } from "./db.ts";
import type { Env } from "./env.ts";
import { toWebp } from "./images.ts";
import { createMailer } from "./mail.ts";
import { registerOAuth } from "./oauth.ts";
import { createPush } from "./push.ts";
import { createHub } from "./realtime.ts";
import { createStorage, type Storage } from "./storage.ts";
import { yes24Catalog } from "./yes24.ts";

// 테스트에서 DB·저장소·시각·fetch를 바꿔 끼울 수 있게 받습니다.
export interface AppOptions {
  env: Env;
  now?: () => Date;
  db?: DbHandle;
  storage?: Storage;
  fetcher?: typeof fetch;
  logger?: boolean;
}

// 올릴 수 있는 그림 형식
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

export async function buildApp(options: AppOptions) {
  const { env } = options;
  // 요청 본문은 3MB까지(업로드는 아래 multipart가 따로 8MB)
  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 3 * 1024 * 1024 });
  const log = (msg: string) => app.log.warn(msg);
  // DB를 엽니다. PostgreSQL에 닿지 않으면 PGlite로 대체합니다(db.ts).
  const handle = options.db ?? (await openDb(env, log));
  const storage = options.storage ?? createStorage(env, log);
  const mailer = createMailer(env, log);
  const hub = createHub();
  // 푸시는 기기 목록이 필요해 업무 로직(lib)을 나중에 부르는 함수로 넘깁니다.
  const push = createPush({
    env,
    log,
    devices: {
      list: (patronId) => lib.people.listDevices(patronId),
      remove: (token) => lib.people.removeDevice(token),
    },
    ...(options.fetcher ? { fetcher: options.fetcher } : {}),
  });
  // 토큰 서명 비밀값. 없으면 켤 때마다 새로 만들어(그래서 다시 켜면 로그인이 풀림) 공개된 기본값으로 서명하지 않게 합니다.
  const secret = env.JWT_SECRET ?? randomBytes(32).toString("hex");
  if (!env.JWT_SECRET)
    log("JWT_SECRET이 없어 임시 비밀값을 만들었습니다. 서버를 다시 켜면 로그인이 풀립니다.");

  // 업무 로직(core)을 만듭니다. 실시간 알림·메일·푸시는 hooks로 연결합니다.
  const lib: Library = createLibrary({
    db: handle.db,
    now: options.now ?? (() => new Date()),
    tokens: createTokenIssuer(secret),
    // 데모 계정(공개 비밀번호) 허용 여부. 운영 서버에서는 꺼야 합니다.
    demo: env.R0_DEMO,
    hooks: {
      onMessage: (m) => hub.onMessage(m),
      onThreadRead: (patronId, by) => hub.onThreadRead(patronId, by),
      // 메일과 푸시는 서로 기다리거나 실패시키지 않습니다(각자 오류를 잡음).
      onReservationReady: async (n) => {
        await Promise.all([mailer.reservationReady(n), push.reservationReady(n)]);
      },
    },
    // YES24 키가 있을 때만 YES24를 서지 출처로 쓰고, 없으면 core가 스냅숏을 씁니다.
    ...(env.YES24_API_KEY
      ? { catalog: yes24Catalog(env.YES24_API_KEY, env.YES24_TIMEOUT_MS, options.fetcher) }
      : {}),
  });
  const router = createRouter(lib);

  // 보안 헤더(helmet). CSP는 웹 앱의 _headers가 정하므로 API에서는 끄고, 다른 주소의 웹이 업로드 그림을 쓸 수 있게 합니다.
  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  });
  // CORS: 허락한 웹 주소에서만 브라우저가 API를 부를 수 있게 합니다.
  await app.register(cors, {
    origin: env.CORS_ORIGINS.split(",")
      .map((o) => o.trim())
      .filter(Boolean),
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  });
  // 횟수 제한은 전역이 아니라 경로마다 켭니다(로그인 등).
  await app.register(rateLimit, { global: false });
  // 앱 로그인 폼(application/x-www-form-urlencoded) 본문 읽기
  await app.register(formbody);
  // 업로드는 파일 하나, 8MB까지
  await app.register(multipart, { limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
  await app.register(websocket);
  // 로컬 저장이면 올린 파일을 /uploads/에서 내려줍니다.
  if (storage.kind === "local") {
    await app.register(fastifyStatic, {
      root: path.resolve(env.UPLOAD_DIR),
      prefix: "/uploads/",
      decorateReply: false,
    });
  }

  app.get("/", async () => ({ name: "R0 API", health: "/api/health" }));
  // 서버 상태(웹의 연결 안내가 씀)
  app.get("/api/status", async () => ({
    db: handle.kind,
    dbFallback: handle.fallback,
    storage: storage.kind,
    yes24: Boolean(env.YES24_API_KEY),
    demo: env.R0_DEMO,
  }));

  // 로그인은 무차별 대입을 막으려고 1분에 20번으로 묶습니다.
  app.route({
    method: "POST",
    url: "/api/auth/:kind",
    config: { rateLimit: { max: 20, timeWindow: "1 minute" } },
    handler: async (req, reply) => {
      const res = await router.handle({
        method: "POST",
        path: req.url.split("?")[0] ?? req.url,
        query: new URLSearchParams(),
        body: req.body,
        authorization: req.headers.authorization ?? null,
      });
      return reply.code(res.status).send(res.body);
    },
  });

  // 업로드: 표지(사서)와 대화 사진(로그인한 사람). sharp로 줄인 WebP를 저장합니다.
  app.post("/api/uploads", async (req, reply) => {
    const actor = await router.authenticate(req.headers.authorization);
    if (!actor)
      return reply
        .code(401)
        .send(errorResponse(new DomainError("unauthorized", "로그인이 필요합니다.")).body);
    const file = await req.file();
    if (!file || !IMAGE_TYPES.has(file.mimetype)) {
      return reply
        .code(400)
        .send(
          errorResponse(
            new DomainError("bad_request", "PNG·JPEG·WebP·GIF 그림만 올릴 수 있습니다."),
          ).body,
        );
    }
    try {
      // ?kind=cover면 표지, 아니면 대화 사진. req.query는 타입이 정해지지 않아 하나씩 확인합니다.
      const kind =
        typeof req.query === "object" &&
        req.query &&
        "kind" in req.query &&
        req.query.kind === "cover"
          ? "cover"
          : "chat";
      if (kind === "cover" && actor.role !== "librarian") {
        return reply
          .code(403)
          .send(
            errorResponse(new DomainError("forbidden", "사서만 표지를 올릴 수 있습니다.")).body,
          );
      }
      // 표지는 600px, 사진은 1200px 폭으로 줄입니다.
      const webp = await toWebp(await file.toBuffer(), kind === "cover" ? 600 : 1200);
      // 이름이 겹치지 않게 무작위 UUID로 저장합니다.
      const url = await storage.put(`${kind}/${randomUUID()}.webp`, webp, "image/webp");
      return reply.code(201).send({ url });
    } catch {
      return reply
        .code(400)
        .send(errorResponse(new DomainError("bad_request", "그림을 읽지 못했습니다.")).body);
    }
  });

  // 실시간 연결. 브라우저 WebSocket은 머리글을 못 붙여 토큰을 주소(?token=)로 받습니다.
  app.get("/ws", { websocket: true }, async (socket, req) => {
    const token = new URL(req.url, "http://localhost").searchParams.get("token");
    const actor = await router.authenticate(token ? `Bearer ${token}` : null);
    if (!actor) {
      socket.send(JSON.stringify({ type: "error", message: "로그인이 필요합니다." }));
      // 4401: 응용이 정하는 닫힘 코드(4000번대). 앱이 "로그인 필요"로 알아듣습니다.
      socket.close(4401, "unauthorized");
      return;
    }
    hub.attach(socket, actor, lib);
  });

  registerOAuth(app, lib);

  // 나머지 /api 요청은 모두 core 라우터 표가 처리합니다.
  app.all("/api/*", async (req, reply) => {
    const url = new URL(req.url, "http://localhost");
    const res = await router.handle({
      method: req.method,
      path: url.pathname,
      query: url.searchParams,
      body: req.body,
      authorization: req.headers.authorization ?? null,
    });
    return reply.code(res.status).send(res.body);
  });

  // 예약 보관 기한 만료·정지 해제를 10분마다 처리합니다.
  const timer = setInterval(
    () => void lib.circulation.maintenance().catch((e: unknown) => app.log.error(e)),
    10 * 60 * 1000,
  );
  // unref: 이 타이머만 남았을 때 프로세스가 끝나지 못하는 일을 막습니다(테스트 종료 등).
  timer.unref();
  // 서버를 닫을 때 타이머를 멈추고, 이 앱이 연 DB면 닫습니다.
  app.addHook("onClose", async () => {
    clearInterval(timer);
    if (!options.db) await handle.close();
  });

  return { app, lib, handle };
}

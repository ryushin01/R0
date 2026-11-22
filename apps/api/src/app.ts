// Fastify 앱 조립. 경로 처리는 @r0/core의 라우터 표를 그대로 쓰고,
// 파일 업로드·WebSocket·앱 로그인 화면처럼 HTTP에만 있는 일을 여기서 더한다.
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
} from "@r0/core";
import Fastify from "fastify";

import { aladinCatalog } from "./aladin.ts";
import { type DbHandle, openDb } from "./db.ts";
import type { Env } from "./env.ts";
import { toWebp } from "./images.ts";
import { createMailer } from "./mail.ts";
import { registerOAuth } from "./oauth.ts";
import { createHub } from "./realtime.ts";
import { createStorage, type Storage } from "./storage.ts";

export interface AppOptions {
  env: Env;
  now?: () => Date;
  db?: DbHandle;
  storage?: Storage;
  fetcher?: typeof fetch;
  logger?: boolean;
}

const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

export async function buildApp(options: AppOptions) {
  const { env } = options;
  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 3 * 1024 * 1024 });
  const log = (msg: string) => app.log.warn(msg);
  const handle = options.db ?? (await openDb(env, log));
  const storage = options.storage ?? createStorage(env, log);
  const mailer = createMailer(env, log);
  const hub = createHub();
  const secret = env.JWT_SECRET ?? randomBytes(32).toString("hex");
  if (!env.JWT_SECRET)
    log("JWT_SECRET이 없어 임시 비밀값을 만들었습니다. 서버를 다시 켜면 로그인이 풀립니다.");

  const lib = createLibrary({
    db: handle.db,
    now: options.now ?? (() => new Date()),
    tokens: createTokenIssuer(secret),
    demo: env.R0_DEMO,
    hooks: {
      onMessage: (m) => hub.onMessage(m),
      onThreadRead: (patronId, by) => hub.onThreadRead(patronId, by),
      onReservationReady: (n) => mailer.reservationReady(n),
    },
    ...(env.ALADIN_TTB_KEY
      ? { catalog: aladinCatalog(env.ALADIN_TTB_KEY, env.ALADIN_TIMEOUT_MS, options.fetcher) }
      : {}),
  });
  const router = createRouter(lib);

  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  });
  await app.register(cors, {
    origin: env.CORS_ORIGINS.split(",")
      .map((o) => o.trim())
      .filter(Boolean),
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  });
  await app.register(rateLimit, { global: false });
  await app.register(formbody);
  await app.register(multipart, { limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
  await app.register(websocket);
  if (storage.kind === "local") {
    await app.register(fastifyStatic, {
      root: path.resolve(env.UPLOAD_DIR),
      prefix: "/uploads/",
      decorateReply: false,
    });
  }

  app.get("/", async () => ({ name: "R0 API", health: "/api/health" }));
  app.get("/api/status", async () => ({
    db: handle.kind,
    dbFallback: handle.fallback,
    storage: storage.kind,
    aladin: Boolean(env.ALADIN_TTB_KEY),
    demo: env.R0_DEMO,
  }));

  // 로그인은 무차별 대입을 막으려고 1분에 20번으로 묶는다.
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

  // 업로드: 표지(사서)와 대화 사진(로그인한 사람). sharp로 줄인 WebP를 저장한다.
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
      const webp = await toWebp(await file.toBuffer(), kind === "cover" ? 600 : 1200);
      const url = await storage.put(`${kind}/${randomUUID()}.webp`, webp, "image/webp");
      return reply.code(201).send({ url });
    } catch {
      return reply
        .code(400)
        .send(errorResponse(new DomainError("bad_request", "그림을 읽지 못했습니다.")).body);
    }
  });

  app.get("/ws", { websocket: true }, async (socket, req) => {
    const token = new URL(req.url, "http://localhost").searchParams.get("token");
    const actor = await router.authenticate(token ? `Bearer ${token}` : null);
    if (!actor) {
      socket.send(JSON.stringify({ type: "error", message: "로그인이 필요합니다." }));
      socket.close(4401, "unauthorized");
      return;
    }
    hub.attach(socket, actor, lib);
  });

  registerOAuth(app, lib);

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

  // 예약 보관 기한 만료·정지 해제를 10분마다 처리
  const timer = setInterval(
    () => void lib.circulation.maintenance().catch((e: unknown) => app.log.error(e)),
    10 * 60 * 1000,
  );
  timer.unref();
  app.addHook("onClose", async () => {
    clearInterval(timer);
    if (!options.db) await handle.close();
  });

  return { app, lib, handle };
}

// 브라우저 데모 백엔드. 서버가 없거나 닿지 않을 때 브라우저 안에서 같은 API를 돌린다.
// PGlite(IndexedDB에 저장) + @r0/core 라우터 + MSW(HTTP·WebSocket 가로채기).
import { PGliteWorker } from "@electric-sql/pglite/worker";
import {
  type Actor,
  createLibrary,
  createRouter,
  createTokenIssuer,
  isSeeded,
  migrate,
  seed,
} from "@r0/core";
import { pgliteDb } from "@r0/core/pglite";
import { clientEventSchema, type Message, parseJson, type ServerEvent } from "@r0/domain";
import { http, HttpResponse, ws } from "msw";
import { setupWorker } from "msw/browser";

/** IndexedDB 이름. 앱마다 따로 두어 검색 웹과 어드민 웹의 데모 데이터가 섞이지 않게 한다. */
export interface DemoOptions {
  dbName: string;
  /** API 기준 주소(예: https://r0-search-ryushin01.pages.dev/api) */
  apiBase: string;
  /** WebSocket 주소(예: wss://…/ws) */
  wsUrl: string;
  /** 서비스 워커 파일 주소(Vite base 기준) */
  workerUrl: string;
  /** 사서가 보낸 메시지에 이용자가 자동으로 답하게 할지(어드민 데모를 살아 있게) */
  autoReply?: boolean;
}

export interface DemoBackend {
  reset(): Promise<void>;
}

// 데모 전용 공개 값. 데모 토큰은 이 브라우저 안에서만 쓰이고 서버로 가지 않는다.
const DEMO_SECRET = "r0-demo-only-public-secret-not-for-production";

/** 업로드한 그림을 줄여 data URL로 바꾼다(데모는 서버 저장소가 없으므로). */
async function toDataUrl(file: File, maxWidth: number): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.8);
}

export async function startDemo(options: DemoOptions): Promise<DemoBackend> {
  const pg = await PGliteWorker.create(
    new Worker(new URL("./pglite.worker.ts", import.meta.url), {
      type: "module",
      name: "r0-pglite",
    }),
    { dataDir: `idb://${options.dbName}` },
  );
  const db = pgliteDb(pg);
  await migrate(db);
  // 브라우저 첫 화면을 빨리 띄우려고 데모 계정 해시 반복 횟수를 낮춘다(공개된 데모 비밀번호).
  if (!(await isSeeded(db))) await seed(db, { hashIterations: 2000 });

  const sockets = new Map<{ send(data: string): void }, Actor>();
  const emit = (patronId: string, event: ServerEvent) => {
    for (const [client, actor] of sockets) {
      if (actor.role === "librarian" || actor.id === patronId) client.send(JSON.stringify(event));
    }
  };

  const replyTimers = new Set<ReturnType<typeof setTimeout>>();
  const lib = createLibrary({
    db,
    now: () => new Date(),
    tokens: createTokenIssuer(DEMO_SECRET),
    demo: true,
    hooks: {
      onMessage(message: Message) {
        emit(message.patronId, { type: "message.new", message });
        if (options.autoReply && message.sender === "librarian") {
          const timer = setTimeout(() => {
            replyTimers.delete(timer);
            void lib.people
              .getPatron(message.patronId)
              .then((p) =>
                lib.messages.send(
                  { id: p.id, role: "patron", name: p.name },
                  { body: "확인했습니다. 감사합니다! (데모 자동 응답)" },
                ),
              )
              .catch(() => undefined);
          }, 2500);
          replyTimers.add(timer);
        }
      },
      onThreadRead(patronId, by) {
        emit(patronId, { type: "thread.read", patronId, by });
      },
    },
  });
  const router = createRouter(lib);
  const base = options.apiBase.replace(/\/$/, "");

  const worker = setupWorker(
    http.post(`${base}/uploads`, async ({ request }) => {
      const actor = await router.authenticate(request.headers.get("authorization"));
      if (!actor)
        return HttpResponse.json(
          { error: { code: "unauthorized", message: "로그인이 필요합니다." } },
          { status: 401 },
        );
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File) || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
        return HttpResponse.json(
          { error: { code: "bad_request", message: "PNG·JPEG·WebP·GIF 그림만 올릴 수 있습니다." } },
          { status: 400 },
        );
      }
      const kind = new URL(request.url).searchParams.get("kind") === "cover" ? 600 : 1000;
      return HttpResponse.json({ url: await toDataUrl(file, kind) }, { status: 201 });
    }),
    http.all(`${base}/*`, async ({ request }) => {
      const url = new URL(request.url);
      let body: unknown = null;
      if (request.method !== "GET" && request.method !== "HEAD") {
        const text = await request.text();
        try {
          body = text ? JSON.parse(text) : null;
        } catch {
          return HttpResponse.json(
            { error: { code: "bad_request", message: "JSON 형식이 아닙니다." } },
            { status: 400 },
          );
        }
      }
      const res = await router.handle({
        method: request.method,
        path: `/api${url.pathname.slice(new URL(base).pathname.length)}`,
        query: url.searchParams,
        body,
        authorization: request.headers.get("authorization"),
      });
      return new HttpResponse(JSON.stringify(res.body), {
        status: res.status,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }),
    ws.link(options.wsUrl).addEventListener("connection", async ({ client }) => {
      const token = client.url.searchParams.get("token");
      const actor = await router.authenticate(token ? `Bearer ${token}` : null);
      if (!actor) {
        client.send(JSON.stringify({ type: "error", message: "로그인이 필요합니다." }));
        client.close(4401, "unauthorized");
        return;
      }
      sockets.set(client, actor);
      client.send(JSON.stringify({ type: "ready", role: actor.role } satisfies ServerEvent));
      client.addEventListener("message", (event) => {
        const parsed = parseJson(clientEventSchema, String(event.data));
        if (!parsed) {
          client.send(JSON.stringify({ type: "error", message: "메시지 형식이 맞지 않습니다." }));
          return;
        }
        if (parsed.type === "ping") client.send(JSON.stringify({ type: "pong" }));
        if (parsed.type === "message.send") {
          void lib.messages
            .send(actor, { body: parsed.body, imageUrl: parsed.imageUrl }, parsed.patronId)
            .catch((e: unknown) =>
              client.send(
                JSON.stringify({
                  type: "error",
                  message: e instanceof Error ? e.message : "보내지 못했습니다.",
                }),
              ),
            );
        }
        if (parsed.type === "thread.read")
          void lib.messages.markRead(actor, parsed.patronId).catch(() => undefined);
      });
      client.addEventListener("close", () => sockets.delete(client));
    }),
  );

  await worker.start({
    serviceWorker: { url: options.workerUrl },
    onUnhandledFrame: "bypass",
    quiet: true,
  });

  // 보관 기한 만료 같은 시간 흐름을 데모에서도 반영
  void lib.circulation.maintenance();

  return {
    async reset() {
      for (const t of replyTimers) clearTimeout(t);
      worker.stop();
      await pg.close();
      await new Promise<void>((resolve) => {
        const req = indexedDB.deleteDatabase(`/pglite/${options.dbName}`);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
    },
  };
}

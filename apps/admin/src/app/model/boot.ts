import type { Backend } from "@r0/web-kit";
import { bootBackend, createApi, createSessionStore, initMonitoring } from "@r0/web-kit";

import { config } from "@/shared/config";

let pending: Promise<Backend> | null = null;

/** 서버 연결(안 되면 데모 백엔드)·세션·측정을 준비한다. 여러 번 불러도 한 번만 준비한다. */
export function boot(): Promise<Backend> {
  pending ??= start();
  return pending;
}

async function start(): Promise<Backend> {
  void initMonitoring({ dsn: config.sentryDsn, app: "admin" });
  const info = await bootBackend({
    demoDbName: "r0-admin-demo",
    demoFlag: config.demo,
    apiUrl: config.apiUrl,
    baseUrl: config.baseUrl,
    autoReply: true,
  });
  const sessions = createSessionStore("r0.admin.session");
  return { info, sessions, api: createApi(info.apiBase, sessions) };
}

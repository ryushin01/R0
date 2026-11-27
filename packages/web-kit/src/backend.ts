// 서버 연결 정하기: 데모 플래그가 켜져 있거나 서버(VITE_API_URL)가 없거나 제한 시간 안에 답하지 않으면
// 브라우저 안 데모 백엔드(PGlite + MSW)로 바꾼다. 화면은 어느 쪽이든 같은 API를 부른다.
import ky from "ky";

export type BackendMode = "server" | "demo" | "fallback";

export interface BackendInfo {
  mode: BackendMode;
  /** API 기준 주소(…/api) */
  apiBase: string;
  /** 실시간 대화 주소(…/ws) */
  wsUrl: string;
  /** 데모 데이터를 처음 상태로 되돌린다(데모·대체일 때만) */
  reset?: () => Promise<void>;
}

export interface BootOptions {
  /** 앱마다 다른 데모 DB 이름 */
  demoDbName: string;
  /** VITE_DEMO_MODE */
  demoFlag: boolean;
  /** VITE_API_URL(예: http://127.0.0.1:4000). 비우면 데모로 동작 */
  apiUrl: string | undefined;
  /** Vite BASE_URL */
  baseUrl: string;
  autoReply?: boolean;
  timeoutMs?: number;
  fetcher?: typeof fetch;
}

export async function probeServer(
  apiUrl: string,
  timeoutMs: number,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const res = await ky.get(`${apiUrl.replace(/\/$/, "")}/api/health`, {
      fetch: fetcher,
      timeout: timeoutMs,
      retry: 0,
      throwHttpErrors: false,
    });
    return res.ok;
  } catch {
    return false;
  }
}

function wsFrom(httpUrl: string): string {
  return httpUrl.replace(/^http/, "ws");
}

export async function bootBackend(options: BootOptions): Promise<BackendInfo> {
  const { apiUrl, demoFlag } = options;
  if (
    apiUrl &&
    !demoFlag &&
    (await probeServer(apiUrl, options.timeoutMs ?? 2500, options.fetcher))
  ) {
    const root = apiUrl.replace(/\/$/, "");
    return { mode: "server", apiBase: `${root}/api`, wsUrl: `${wsFrom(root)}/ws` };
  }
  const origin = window.location.origin;
  const base = options.baseUrl.replace(/\/$/, "");
  const apiBase = `${origin}${base}/api`;
  const wsUrl = `${wsFrom(origin)}${base}/ws`;
  const { startDemo } = await import("@r0/demo");
  const demo = await startDemo({
    dbName: options.demoDbName,
    apiBase,
    wsUrl,
    workerUrl: `${base}/mockServiceWorker.js`,
    autoReply: options.autoReply ?? false,
  });
  return { mode: demoFlag || !apiUrl ? "demo" : "fallback", apiBase, wsUrl, reset: demo.reset };
}

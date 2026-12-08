// 앱이 시작할 때 한 번 하는 준비: 측정 켜기 → 서버 연결 정하기(안 되면 데모) → 세션 저장소·API 클라이언트.
import { createApi } from "./api.ts";
import { bootBackend } from "./backend.ts";
import { initMonitoring, type MonitoringOptions } from "./monitoring.ts";
import type { Backend } from "./react.tsx";
import { createSessionStore } from "./session.ts";

export interface AppBootOptions {
  app: MonitoringOptions["app"];
  /** Sentry DSN(없으면 Sentry를 불러오지 않음) */
  sentryDsn: string | undefined;
  /** VITE_DEMO_MODE */
  demo: boolean;
  /** VITE_API_URL */
  apiUrl: string | undefined;
  /** Vite BASE_URL */
  baseUrl: string;
  /** 데모 이용자가 사서 메시지에 자동으로 답할지(어드민) */
  autoReply?: boolean;
  /** 준비에 실패했을 때 화면에 보일 안내 */
  failText: string;
}

/** 준비 결과. 실패해도 예외 대신 안내 문구를 담아, 화면이 `use()`로 그대로 읽을 수 있게 한다. */
export type BootResult = { backend: Backend; error: null } | { backend: null; error: string };

/** 여러 번 불러도 한 번만 준비하는 함수를 만든다(같은 Promise를 돌려준다). */
export function createBoot(options: AppBootOptions): () => Promise<BootResult> {
  // 첫 호출에서 만든 Promise를 기억합니다(??=: 비어 있을 때만 넣기). 이후 호출은 같은 Promise를 받으므로 React가 여러 번 그려도 준비는 한 번입니다.
  let pending: Promise<BootResult> | null = null;
  return () => {
    pending ??= start(options).then(
      (backend): BootResult => ({ backend, error: null }),
      // 실패해도 거부(reject)하지 않고 안내 문구를 담은 결과로 바꿔, use()를 쓰는 화면이 오류 경계 없이 안내를 보일 수 있습니다.
      (error: unknown): BootResult => {
        console.error(error);
        return { backend: null, error: options.failText };
      },
    );
    return pending;
  };
}

async function start(options: AppBootOptions): Promise<Backend> {
  // 측정은 기다리지 않고 켭니다(첫 화면을 늦추지 않음).
  void initMonitoring({ dsn: options.sentryDsn, app: options.app });
  const info = await bootBackend({
    demoDbName: `r0-${options.app}-demo`,
    demoFlag: options.demo,
    apiUrl: options.apiUrl,
    baseUrl: options.baseUrl,
    autoReply: options.autoReply ?? false,
  });
  const sessions = createSessionStore(`r0.${options.app}.session`);
  return { info, sessions, api: createApi(info.apiBase, sessions) };
}

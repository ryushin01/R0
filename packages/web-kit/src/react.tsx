import { HudButton, StatusBanner } from "@r0/ui";
import { createContext, type ReactNode, useContext, useState } from "react";

import type { Api } from "./api.ts";
import type { BackendInfo } from "./backend.ts";
import { type SessionStore, useSession } from "./session.ts";

export interface Backend {
  info: BackendInfo;
  api: Api;
  sessions: SessionStore;
}

const BackendContext = createContext<Backend | null>(null);

export function BackendProvider({ value, children }: { value: Backend; children: ReactNode }) {
  return <BackendContext value={value}>{children}</BackendContext>;
}

export function useBackend(): Backend {
  const value = useContext(BackendContext);
  if (!value) throw new Error("BackendProvider 안에서만 쓸 수 있습니다.");
  return value;
}

/** 서버 연결 정보(서버·데모·대체 중 무엇인지, 주소) */
export function useBackendInfo() {
  return useBackend().info;
}

export function useApi(): Api {
  return useBackend().api;
}

export function useSessions(): SessionStore {
  return useBackend().sessions;
}

/** 지금 로그인한 사람(없으면 null). 로그인·로그아웃하면 다시 그린다. */
export function useCurrentUser() {
  return useSession(useBackend().sessions)?.user ?? null;
}

/** 지금 로그인의 접근 토큰(없으면 null) */
export function useToken(): string | null {
  return useSession(useBackend().sessions)?.token ?? null;
}

/** 데모·오프라인 대체 안내 띠와 '데이터 초기화' 버튼 */
export function BackendStatus() {
  const { info, sessions } = useBackend();
  const [busy, setBusy] = useState(false);
  if (info.mode === "server") return null;
  const message =
    info.mode === "demo"
      ? "공개 데모입니다. 데이터는 이 브라우저 안(PGlite)에만 저장되고, 이용자 정보는 모두 가상입니다."
      : "서버에 닿지 않아 브라우저 안의 오프라인 데이터로 표시 중입니다.";
  return (
    <StatusBanner
      action={
        info.reset ? (
          <HudButton
            size="sm"
            tone="quiet"
            disabled={busy}
            onClick={async () => {
              if (
                !window.confirm(
                  "데모 데이터를 처음 상태로 되돌릴까요? 바꾼 내용과 로그인이 모두 지워집니다.",
                )
              )
                return;
              setBusy(true);
              sessions.set(null);
              await info.reset?.();
              window.location.reload();
            }}
          >
            데이터 초기화
          </HudButton>
        ) : null
      }
    >
      {message}
    </StatusBanner>
  );
}

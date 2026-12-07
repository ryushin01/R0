// [파일 설명] 백엔드(API·세션·연결 정보)를 React 화면에 나눠 주는 Context와 훅, 데모·오프라인 안내 띠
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
  // React 19부터는 <Context>를 바로 Provider로 씁니다.
  return <BackendContext value={value}>{children}</BackendContext>;
}

export function useBackend(): Backend {
  const value = useContext(BackendContext);
  // Provider 밖에서 부르는 실수를 바로 알 수 있게 오류를 던집니다.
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
  // useSession이 저장소를 구독하므로 로그인·로그아웃하면 이 훅을 쓰는 화면이 다시 그려집니다.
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
  // 진짜 서버에 붙었으면 띠를 보이지 않습니다.
  if (info.mode === "server") return null;
  const message =
    info.mode === "demo"
      ? "공개 데모입니다. 데이터는 이 브라우저 안(PGlite)에만 저장되고, 이용자 정보는 모두 가상입니다."
      : "서버에 닿지 않아 브라우저 안의 오프라인 데이터로 표시 중입니다.";
  return (
    <StatusBanner
      action={
        // 초기화할 수 있는 데모·대체일 때만 버튼
        info.reset ? (
          <HudButton
            size="sm"
            tone="quiet"
            disabled={busy}
            onClick={async () => {
              // 되돌리기 어려운 일이라 한 번 확인합니다.
              if (
                !window.confirm(
                  "데모 데이터를 처음 상태로 되돌릴까요? 바꾼 내용과 로그인이 모두 지워집니다.",
                )
              )
                return;
              setBusy(true);
              // 로그인도 지우고 데모 DB를 처음 상태로 만든 뒤 페이지를 새로 읽습니다.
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

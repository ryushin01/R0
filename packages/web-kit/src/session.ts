// 로그인 상태(토큰)를 브라우저 저장소에 두고, 읽을 때 zod/mini로 다시 검증한다.
import { type Session, sessionSchema } from "@r0/domain";
import { useSyncExternalStore } from "react";

export interface SessionStore {
  get(): Session | null;
  set(session: Session | null): void;
  subscribe(listener: () => void): () => void;
}

export function createSessionStore(
  key: string,
  // 기본은 localStorage. 테스트에서는 가짜 저장소를 넣습니다.
  storage: Storage = window.localStorage,
): SessionStore {
  const listeners = new Set<() => void>();
  // 읽은 값을 기억해 둡니다. undefined는 "아직 읽지 않음", null은 "로그인 안 함"
  let cached: Session | null | undefined;

  function read(): Session | null {
    try {
      const raw = storage.getItem(key);
      if (!raw) return null;
      // 저장소 값은 사용자가 고칠 수 있는 외부 입력이라 스키마로 확인하고, 만료된 세션은 없는 것으로 봅니다.
      const parsed = sessionSchema.safeParse(JSON.parse(raw));
      if (!parsed.success || new Date(parsed.data.expiresAt) < new Date()) return null;
      return parsed.data;
    } catch {
      return null;
    }
  }

  return {
    get() {
      if (cached === undefined) cached = read();
      return cached;
    },
    set(session) {
      cached = session;
      if (session) storage.setItem(key, JSON.stringify(session));
      else storage.removeItem(key);
      // 바뀌면 구독한 화면들에 알립니다.
      for (const l of listeners) l();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

// useSyncExternalStore: React 바깥 저장소를 구독해, 값이 바뀌면 다시 그리고 동시 렌더링 중에도 화면마다 값이 어긋나지 않게 합니다. 세 번째 인자는 서버 렌더링용 값입니다.
export function useSession(store: SessionStore): Session | null {
  return useSyncExternalStore(store.subscribe, store.get, () => null);
}

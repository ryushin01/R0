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
  storage: Storage = window.localStorage,
): SessionStore {
  const listeners = new Set<() => void>();
  let cached: Session | null | undefined;

  function read(): Session | null {
    try {
      const raw = storage.getItem(key);
      if (!raw) return null;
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
      for (const l of listeners) l();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useSession(store: SessionStore): Session | null {
  return useSyncExternalStore(store.subscribe, store.get, () => null);
}

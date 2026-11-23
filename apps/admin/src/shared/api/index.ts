import { type Api, type SessionStore, useBackend, useSession } from "@r0/web-kit";

export { ApiError, type Backend, BackendProvider, BackendStatus } from "@r0/web-kit";

export function useBackendInfo() {
  return useBackend().info;
}

export function useApi(): Api {
  return useBackend().api;
}

export function useSessions(): SessionStore {
  return useBackend().sessions;
}

/** 지금 로그인한 사서(없으면 null) */
export function useCurrentUser() {
  return useSession(useBackend().sessions)?.user ?? null;
}

export function useToken(): string | null {
  return useSession(useBackend().sessions)?.token ?? null;
}

/** 쿼리 키. 대출·반납·예약을 바꾸면 circulation 아래를 모두 무효화한다. */
export const keys = {
  stats: ["circulation", "stats"] as const,
  loans: (status: string, q: string) => ["circulation", "loans", status, q] as const,
  reservations: (status: string) => ["circulation", "reservations", status] as const,
  books: (params: string) => ["books", params] as const,
  book: (id: string) => ["book", id] as const,
  catalog: (q: string, kind: string) => ["catalog", q, kind] as const,
  patrons: (q: string) => ["circulation", "patrons", q] as const,
  patron: (id: string) => ["circulation", "patron", id] as const,
  patronLoans: (id: string) => ["circulation", "patron-loans", id] as const,
  threads: ["threads"] as const,
  messages: (patronId: string) => ["messages", patronId] as const,
  feed: ["feed"] as const,
};

export { RealtimeProvider, useRealtime } from "./realtime.tsx";

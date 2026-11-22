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

/** 지금 로그인한 이용자(없으면 null) */
export function useCurrentUser() {
  return useSession(useBackend().sessions)?.user ?? null;
}

/** 쿼리 키. 대출·예약을 바꾸면 이 키들을 무효화한다. */
export const keys = {
  search: (params: string) => ["search", params] as const,
  book: (id: string) => ["book", id] as const,
  related: (id: string) => ["related", id] as const,
  newArrivals: ["new-arrivals"] as const,
  feed: ["feed"] as const,
  shelves: ["shelves"] as const,
  me: ["me"] as const,
  myLoans: (status: string) => ["me", "loans", status] as const,
  myReservations: ["me", "reservations"] as const,
};

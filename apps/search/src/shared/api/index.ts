export {
  ApiError,
  type Backend,
  BackendProvider,
  BackendStatus,
  errorMessage,
  useApi,
  useBackendInfo,
  useCurrentUser,
  useSessions,
} from "@r0/web-kit";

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

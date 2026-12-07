// [파일 설명] shared/api 공개 창구. API·세션 훅은 @r0/web-kit에서 가져오고, 이 앱이 쓰는 데이터 캐시 키(쿼리 키)를 한곳에 모읍니다.
// 화면 코드가 @r0/web-kit을 직접 알지 않고 "@/shared/api"만 쓰게 하는 창구 역할입니다.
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

// 쿼리 키는 TanStack Query가 캐시를 구분하는 이름표입니다. 한곳에 모아야 오타 없이 같은 캐시를 찾고 지울 수 있습니다.
export const keys = {
  // 함수로 된 키는 값(검색 조건 등)마다 따로 캐시됩니다. as const는 배열을 [문자열, 문자열] 튜플 타입으로 굳힙니다.
  search: (params: string) => ["search", params] as const,
  book: (id: string) => ["book", id] as const,
  related: (id: string) => ["related", id] as const,
  newArrivals: ["new-arrivals"] as const,
  feed: ["feed"] as const,
  shelves: ["shelves"] as const,
  // "me"로 시작하는 키들(내 정보·내 대출·내 예약)은 invalidateQueries({ queryKey: keys.me }) 한 번으로 함께 새로 받습니다.
  me: ["me"] as const,
  myLoans: (status: string) => ["me", "loans", status] as const,
  myReservations: ["me", "reservations"] as const,
};

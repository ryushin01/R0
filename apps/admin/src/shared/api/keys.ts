// [파일 설명] TanStack Query 캐시 키 모음. 키를 한곳에 두어 오타로 캐시가 엇갈리는 일을 막습니다.
// 대출·반납·예약을 바꾸면 "circulation"으로 시작하는 키를 모두 무효화해(접두사 일치) 관련 목록이 함께 새로 받아집니다.
export const keys = {
  // as const: 배열을 읽기 전용 튜플 타입으로 고정합니다(키 모양이 타입으로 남음).
  stats: ["circulation", "stats"] as const,
  // 조건이 들어가는 키는 함수로 만들어, 조건마다 결과를 따로 보관합니다.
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

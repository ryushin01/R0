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

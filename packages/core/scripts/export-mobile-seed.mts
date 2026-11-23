// Flutter 앱 데모용 시드 내보내기: PGlite에 시드를 넣고 앱이 쓰는 모양(JSON)으로 apps/mobile/assets/demo/seed.json에 쓴다.
// 날짜는 seededAt 기준이라 앱이 '지금'으로 옮겨 쓴다. 실행: pnpm --filter @r0/core export:mobile-seed
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { titleInitials } from "../src/books.ts";
import { createTestLibrary } from "../src/pglite.ts";

const now = new Date();
const { lib, pg } = await createTestLibrary({ now });
const actor = { id: "patron-01", role: "patron" as const, name: "이하늘" };

// 검색은 한 번에 100건까지라 쪽을 넘겨 가며 모든 자료(도서·음반)를 담는다.
const books = [];
for (let page = 1; ; page += 1) {
  const result = await lib.books.search({ size: 100, sort: "title", page });
  for (const b of result.items) {
    const detail = await lib.books.getBook(b.id);
    books.push({ ...detail, initials: titleInitials(b.title) });
  }
  if (page * 100 >= result.total) break;
}
const out = {
  seededAt: now.toISOString(),
  patron: await lib.people.me(actor),
  books,
  loans: await lib.circulation.listLoans("all", undefined, actor.id),
  reservations: await lib.circulation.listReservations("active", actor.id),
  feed: await lib.books.feed(),
  messages: await lib.messages.list(actor),
};
await pg.close();
const file = path.resolve(import.meta.dirname, "../../../apps/mobile/assets/demo/seed.json");
await writeFile(file, `${JSON.stringify(out)}\n`);
console.info(`앱 데모 시드: 책 ${books.length}권, 대출 ${out.loans.length}건 → ${file}`);

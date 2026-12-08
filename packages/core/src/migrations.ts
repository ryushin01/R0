// 스키마 마이그레이션. 번호 순서대로 한 번씩 적용하고 schema_migrations에 남긴다.
import * as z from "zod/mini";

import type { Db } from "./db.ts";
import { many } from "./db.ts";

export const MIGRATIONS: { id: number; name: string; sql: string }[] = [
  {
    id: 1,
    name: "init",
    sql: `
create table books (
  id text primary key,
  isbn13 text not null unique,
  title text not null,
  author text not null,
  publisher text not null,
  pub_year int not null,
  pages int,
  kdc text not null,
  category text not null,
  initials text not null default '',
  cover_url text,
  cover_credit text,
  source text not null check (source in ('openlibrary', 'aladin', 'manual')),
  source_url text,
  added_at timestamptz not null default now()
);
create index books_kdc_idx on books (kdc);
create index books_year_idx on books (pub_year);

create table patrons (
  id text primary key,
  card_no text not null unique,
  name text not null,
  email text not null unique,
  role text not null check (role in ('patron', 'librarian')),
  password_hash text not null,
  status text not null default 'active' check (status in ('active', 'suspended')),
  suspended_until timestamptz,
  created_at timestamptz not null default now()
);

create sequence copy_no_seq start 1;
create table copies (
  id text primary key,
  book_id text not null references books (id) on delete cascade,
  call_number text not null,
  location text not null,
  status text not null check (status in ('available', 'on_loan', 'held', 'repair', 'lost')),
  acquired_at timestamptz not null default now()
);
create index copies_book_idx on copies (book_id);

create table loans (
  id text primary key,
  copy_id text not null references copies (id) on delete cascade,
  patron_id text not null references patrons (id) on delete cascade,
  loaned_at timestamptz not null,
  due_at timestamptz not null,
  returned_at timestamptz,
  renew_count int not null default 0
);
create index loans_patron_open_idx on loans (patron_id) where returned_at is null;
create unique index loans_copy_open_idx on loans (copy_id) where returned_at is null;

create table reservations (
  id text primary key,
  book_id text not null references books (id) on delete cascade,
  patron_id text not null references patrons (id) on delete cascade,
  status text not null check (status in ('waiting', 'ready', 'fulfilled', 'cancelled', 'expired')),
  copy_id text references copies (id) on delete set null,
  created_at timestamptz not null,
  ready_until timestamptz
);
create unique index reservations_active_idx on reservations (book_id, patron_id)
  where status in ('waiting', 'ready');

create table messages (
  id text primary key,
  patron_id text not null references patrons (id) on delete cascade,
  sender text not null check (sender in ('patron', 'librarian')),
  sender_name text not null,
  body text not null,
  image_url text,
  created_at timestamptz not null,
  read_at timestamptz
);
create index messages_thread_idx on messages (patron_id, created_at);

create table feed (
  id text primary key,
  kind text not null check (kind in ('notice', 'new_arrival', 'event')),
  title text not null,
  body text not null,
  book_id text references books (id) on delete set null,
  published_at timestamptz not null
);

create table auth_codes (
  code text primary key,
  patron_id text not null references patrons (id) on delete cascade,
  challenge text not null,
  redirect_uri text not null,
  expires_at timestamptz not null
);

create table devices (
  token text primary key,
  patron_id text not null references patrons (id) on delete cascade,
  platform text not null,
  created_at timestamptz not null default now()
);
`,
  },
  {
    id: 2,
    name: "books_source_yes24",
    // 알라딘 Open API가 종료되어 서지 출처에 yes24를 더한다. 이미 들인 aladin 행은 그대로 둔다.
    sql: `
alter table books drop constraint books_source_check;
alter table books add constraint books_source_check check (source in ('openlibrary', 'aladin', 'yes24', 'manual'))
`,
  },
  {
    id: 3,
    name: "books_intro",
    // 책소개·목차·작가 소개. 목록에는 싣지 않고 책 상세에서만 읽는다.
    sql: `
alter table books add column description text;
alter table books add column toc text;
alter table books add column author_bio text
`,
  },
  {
    id: 4,
    name: "books_kind",
    // 자료 유형(도서·음반). 음반의 식별번호는 ISBN이 아니라 바코드(EAN-13)이지만 같은 칸에 둔다.
    sql: `
alter table books add column kind text not null default 'book' check (kind in ('book', 'music'));
create index books_kind_idx on books (kind)
`,
  },
  {
    id: 5,
    name: "books_source_musicbrainz",
    // 음반 서지를 MusicBrainz(CC0)에서 가져와 출처에 musicbrainz를 더한다. 분야(장르) 필터용 색인도 둔다.
    sql: `
alter table books drop constraint books_source_check;
alter table books add constraint books_source_check check (source in ('openlibrary', 'aladin', 'yes24', 'musicbrainz', 'manual'));
create index books_category_idx on books (category)
`,
  },
];

export async function migrate(db: Db): Promise<number[]> {
  // 적용 기록 표가 없으면 만듭니다(첫 실행).
  await db.exec(
    "create table if not exists schema_migrations (id int primary key, name text not null, applied_at timestamptz not null default now())",
  );
  // 이미 적용한 번호들
  const done = new Set(
    (await many(db, z.object({ id: z.number() }), "select id from schema_migrations")).map(
      (r) => r.id,
    ),
  );
  const applied: number[] = [];
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    // 마이그레이션 하나를 트랜잭션으로: 중간에 실패하면 그 번호 전체가 되돌려져 반쯤 적용된 상태가 남지 않습니다.
    await db.transaction(async (tx) => {
      // SQL 묶음을 ;+줄바꿈으로 나눠 한 문장씩 실행합니다(자리표시자를 쓰는 query는 한 번에 한 문장만 받음).
      for (const statement of m.sql
        .split(/;\s*\n/)
        .map((s) => s.trim())
        .filter(Boolean)) {
        await tx.query(statement);
      }
      await tx.query("insert into schema_migrations (id, name) values ($1, $2)", [m.id, m.name]);
    });
    applied.push(m.id);
  }
  return applied;
}

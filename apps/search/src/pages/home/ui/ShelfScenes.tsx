import type { BookSummary, FeedItem, SearchResult } from "@r0/domain";
import { KDC_CLASSES } from "@r0/domain";
import { hudButton, LogPanel } from "@r0/ui";
import { Link } from "react-router";

import { formatDate, pad } from "@/shared/lib";

import { Scene } from "./Scene.tsx";
import * as s from "./scenes.css.ts";

const ALIGN = ["left", "center", "right", "center"] as const;
const TILT = [
  { x: 4, y: 8 },
  { x: -5, y: 0 },
  { x: 0, y: -9 },
  { x: 5, y: 0 },
];

/** 첫 화면에 따로 보이는 장르 서가(많이 찾는 분야) */
const FEATURED_GENRES = ["추리소설", "판타지소설", "SF소설", "라이트노벨", "만화", "가요"];

export interface ShelfScenesProps {
  /** 많이 빌린 순 위쪽 장서(서가마다 몇 권씩 보임) */
  books: BookSummary[];
  /** 전체 장서의 분류·분야별 권수 */
  facets: SearchResult["facets"];
  /** 지금 빌릴 수 있는 장서의 분류별 권수(불러오기 전에는 없음) */
  availableFacets?: SearchResult["facets"] | undefined;
  newArrivals: BookSummary[];
  feed: FeedItem[];
}

/** 첫 화면 아래로 이어지는 장면들: 분류별 서가 10곳, 장르 서가, 새로 들어온 책, 도서관 소식 */
export function ShelfScenes({
  books,
  facets,
  availableFacets,
  newArrivals,
  feed,
}: ShelfScenesProps) {
  const shelves = KDC_CLASSES.map((k) => ({
    ...k,
    total: facets.kdc.find((f) => f.code === k.code)?.count ?? 0,
    available: availableFacets?.kdc.find((f) => f.code === k.code)?.count,
    top: books.filter((b) => b.kdc === k.code).slice(0, 4),
  })).filter((k) => k.total > 0);
  const genres = FEATURED_GENRES.flatMap((name) => {
    const found = facets.categories.find((c) => c.name === name);
    return found ? [found] : [];
  });
  const count = shelves.length + 3;

  return (
    <>
      {shelves.map((k, i) => (
        <Scene
          key={k.code}
          align={ALIGN[i % 4] ?? "left"}
          tilt={TILT[i % 4]}
          id={`shelf-${k.code}`}
        >
          <LogPanel
            label={`Shelf ${pad(i + 1)}/${pad(count)} · KDC ${k.code}`}
            heading={`${k.code} ${k.name} · ${k.label}`}
            showHeading
            id={`shelf-${k.code}-panel`}
          >
            <p className={s.stats}>
              {k.room} · 장서 {k.total}권
              {k.available === undefined ? null : ` · 지금 빌릴 수 있는 책 ${k.available}권`}
            </p>
            <ul className={s.books}>
              {k.top.map((b) => (
                <li key={b.id}>
                  <Link className={s.bookLink} to={`/books/${b.id}`}>
                    {b.title}
                  </Link>{" "}
                  <span className={s.bookMeta}>{b.author}</span>
                </li>
              ))}
            </ul>
            <div className={s.more}>
              <Link className={hudButton({ size: "sm" })} to={`/search?kdc=${k.code}`}>
                {k.name} 서가 전체 보기
              </Link>
            </div>
          </LogPanel>
        </Scene>
      ))}

      <Scene align="right" tilt={{ x: 5, y: 0 }} id="genres">
        <LogPanel
          label={`Log ${pad(count - 2)}/${pad(count)} · Genre`}
          heading="장르 서가"
          showHeading
          id="genres-panel"
        >
          <p className={s.stats}>추리·판타지·SF·라이트노벨부터 만화·음반까지 분야별로 찾아보세요</p>
          <ul className={s.books}>
            {genres.map((g) => (
              <li key={g.name}>
                <Link
                  className={s.bookLink}
                  to={`/search?${new URLSearchParams({ category: g.name }).toString()}`}
                >
                  {g.name}
                </Link>{" "}
                <span className={s.bookMeta}>{g.count}종</span>
              </li>
            ))}
          </ul>
        </LogPanel>
      </Scene>

      <Scene align="left" tilt={{ x: 0, y: 8 }} id="new-arrivals">
        <LogPanel
          label={`Log ${pad(count - 1)}/${pad(count)} · New`}
          heading="새로 들어온 책"
          showHeading
          id="new-panel"
        >
          <ul className={s.books}>
            {newArrivals.slice(0, 6).map((b) => (
              <li key={b.id}>
                <Link className={s.bookLink} to={`/books/${b.id}`}>
                  {b.title}
                </Link>{" "}
                <span className={s.bookMeta}>
                  {b.author} · {b.publisher}
                </span>
              </li>
            ))}
          </ul>
        </LogPanel>
      </Scene>

      <Scene align="center" tilt={{ x: -4, y: 0 }} id="news">
        <LogPanel
          label={`Log ${pad(count)}/${pad(count)} · News`}
          heading="도서관 소식"
          showHeading
          id="news-panel"
        >
          <ul className={s.books}>
            {feed
              .filter((f) => f.kind !== "new_arrival")
              .slice(0, 3)
              .map((f) => (
                <li key={f.id}>
                  <strong>{f.title}</strong>{" "}
                  <span className={s.bookMeta}>{formatDate(f.publishedAt)}</span>
                  <br />
                  <span className={s.bookMeta}>{f.body}</span>
                </li>
              ))}
          </ul>
          <div className={s.more}>
            <Link className={hudButton({ tone: "accent" })} to="/search">
              장서 검색 시작
            </Link>{" "}
            <a className={hudButton()} href="/feed.xml" type="application/rss+xml">
              RSS 구독
            </a>
          </div>
        </LogPanel>
      </Scene>
    </>
  );
}

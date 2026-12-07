// [파일 설명] 첫 화면 아래로 이어지는 장면들: 분류(KDC)별 서가, 장르 서가, 새로 들어온 책, 도서관 소식(RSS)
import type { BookSummary, FeedItem, SearchResult } from "@r0/domain";
// KDC_CLASSES: 한국십진분류(KDC)의 대분류 10개(000 총류 ~ 900 역사)와 자료실 위치
import { KDC_CLASSES } from "@r0/domain";
// LogPanel: 작은 머리글·빗금 막대가 있는 "로그" 모양 패널(공통 화면 요소)
import { hudButton, LogPanel } from "@r0/ui";
import { Link } from "react-router";

// pad: 숫자 앞을 0으로 채웁니다(3 → "03"). 머리글 "Shelf 03/13"에 씁니다.
import { formatDate, pad } from "@/shared/lib";

import { Scene } from "./Scene.tsx";
import * as s from "./scenes.css.ts";

// 장면마다 패널 위치를 왼쪽·가운데·오른쪽·가운데로 돌아가며 바꿔 지루하지 않게 합니다.
const ALIGN = ["left", "center", "right", "center"] as const;
// 장면마다 다른 기울기(도). 네 개를 돌아가며 씁니다.
const TILT = [
  { x: 4, y: 8 },
  { x: -5, y: 0 },
  { x: 0, y: -9 },
  { x: 5, y: 0 },
];

// 첫 화면에 바로 보일 인기 분야(장르) 이름
const FEATURED_GENRES = ["추리소설", "판타지소설", "SF소설", "라이트노벨", "만화", "가요"];

export interface ShelfScenesProps {
  // 많이 빌린 순 위쪽 장서(서가마다 몇 권씩 보임)
  books: BookSummary[];
  // SearchResult["facets"]는 검색 결과 타입에서 facets 칸의 타입만 꺼내 쓰는 문법(인덱스 접근 타입)입니다.
  facets: SearchResult["facets"];
  // 지금 빌릴 수 있는 장서의 분류별 권수. 아직 불러오지 못했으면 undefined입니다.
  availableFacets?: SearchResult["facets"] | undefined;
  newArrivals: BookSummary[];
  feed: FeedItem[];
}

export function ShelfScenes({
  books,
  facets,
  availableFacets,
  newArrivals,
  feed,
}: ShelfScenesProps) {
  // 분류마다 서가 정보를 만듭니다. ...k로 원래 분류 정보(코드·이름·자료실)를 펼치고 계산한 값을 더합니다.
  const shelves = KDC_CLASSES.map((k) => ({
    ...k,
    total: facets.kdc.find((f) => f.code === k.code)?.count ?? 0,
    // 지금 빌릴 수 있는 권수(아직 모르면 undefined)
    available: availableFacets?.kdc.find((f) => f.code === k.code)?.count,
    // 많이 빌린 순 100권 중 이 분류의 앞 4권
    top: books.filter((b) => b.kdc === k.code).slice(0, 4),
    // 책이 한 권도 없는 분류 서가는 빼고 보여 줍니다.
  })).filter((k) => k.total > 0);
  // 고른 장르 중 실제 장서에 있는 것만 남깁니다. flatMap은 빈 배열([])을 돌려주면 그 항목을 빼 줍니다(map + filter를 한 번에).
  const genres = FEATURED_GENRES.flatMap((name) => {
    const found = facets.categories.find((c) => c.name === name);
    return found ? [found] : [];
  });
  // 전체 장면 수 = 분류 서가 수 + 장르·새 책·소식 3개(머리글 "n/전체"에 씀)
  const count = shelves.length + 3;

  return (
    <>
      {/* 분류 서가마다 장면 하나. key는 목록에서 각 항목을 구별하는 값(바뀌지 않는 분류 코드)입니다. */}
      {shelves.map((k, i) => (
        <Scene
          key={k.code}
          // i % 4: 0,1,2,3,0,1…로 돌아가는 번호. 배열 밖을 읽을 수 있다고 타입이 알려 주므로 ?? 로 기본값을 둡니다.
          align={ALIGN[i % 4] ?? "left"}
          tilt={TILT[i % 4]}
          id={`shelf-${k.code}`}
        >
          <LogPanel
            // 장식용 작은 머리글(화면 낭독기에서는 숨김)
            label={`Shelf ${pad(i + 1)}/${pad(count)} · KDC ${k.code}`}
            // 문서 구조를 위한 진짜 제목(h2). 화면 낭독기의 제목 목록에도 나타납니다.
            heading={`${k.code} ${k.name} · ${k.label}`}
            showHeading
            id={`shelf-${k.code}-panel`}
          >
            <p className={s.stats}>
              {k.room} · 장서 {k.total}권
              {/* 빌릴 수 있는 권수를 아직 모르면 이 부분을 빼고 보여 줍니다. */}
              {k.available === undefined ? null : ` · 지금 빌릴 수 있는 책 ${k.available}권`}
            </p>
            <ul className={s.books}>
              {k.top.map((b) => (
                <li key={b.id}>
                  <Link className={s.bookLink} to={`/books/${b.id}`}>
                    {b.title}
                    {/* {" "}는 JSX에서 줄을 바꿀 때 사라지는 빈칸 한 칸을 일부러 넣는 방법입니다. */}
                  </Link>{" "}
                  <span className={s.bookMeta}>{b.author}</span>
                </li>
              ))}
            </ul>
            <div className={s.more}>
              {/* 그 분류로 필터를 건 검색 결과로 갑니다. */}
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
                  // 분야 이름에 한글·띄어쓰기가 있으므로 URLSearchParams로 주소에 안전하게 넣습니다.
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

      {/* 새로 들어온 책 장면(최대 6권) */}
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
              // 신착 소식은 바로 위 장면에서 보였으므로 빼고, 공지·행사 앞 3개만 보여 줍니다.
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
            {/* RSS 피드(빌드할 때 만든 정적 파일 /feed.xml). type으로 링크가 RSS임을 알려 줍니다. */}
            <a className={hudButton()} href="/feed.xml" type="application/rss+xml">
              RSS 구독
            </a>
          </div>
        </LogPanel>
      </Scene>
    </>
  );
}

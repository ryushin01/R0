import { crtTitle, ScrollCue } from "@r0/ui";
import { useQuery } from "@tanstack/react-query";

import { SearchBox } from "@/features/search-box";
import { keys, useApi } from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";

import * as s from "./home.css.ts";
import { ShelfScenes } from "./ShelfScenes.tsx";

/** 첫 화면: 오프닝 제목과 검색칸, 아래로 분류별 서가 장면 */
export function HomePage() {
  useDocumentTitle("");
  const api = useApi();
  const all = useQuery({
    queryKey: keys.shelves,
    queryFn: () => api.search({ size: 100, sort: "popular" }),
  });
  // 서가별 권수는 위 100권이 아니라 전체 장서에서 센다(분류·분야 패싯).
  const available = useQuery({
    queryKey: [...keys.shelves, "available"],
    queryFn: () => api.search({ size: 1, available: true }),
  });
  const arrivals = useQuery({ queryKey: keys.newArrivals, queryFn: () => api.newArrivals() });
  const feed = useQuery({ queryKey: keys.feed, queryFn: () => api.feed() });
  const total = all.data?.total;

  function next() {
    const scenes = [...document.querySelectorAll<HTMLElement>("[data-scene]")];
    const target = scenes.find((el) => el.getBoundingClientRect().top > 8);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div className={s.page}>
      <section className={s.opening} aria-labelledby="opening-title">
        <h1 id="opening-title" className={`${s.title} ${crtTitle}`}>
          R<span className={s.zero}>0</span>: Read Zero
        </h1>
        <p className={s.subtitle}>
          도서관 내부 검색
          <br />
          분류·연도·대출 가능 여부로 장서를 찾고, 서가에 없으면 예약합니다
        </p>
        <SearchBox size="lg" />
        <p className={s.status} role="status">
          {total === undefined
            ? "서가를 불러오는 중"
            : `장서 ${total}권 · 아래로 내려 서가를 둘러보세요`}
        </p>
      </section>
      {all.data ? (
        <ShelfScenes
          books={all.data.items}
          facets={all.data.facets}
          availableFacets={available.data?.facets}
          newArrivals={arrivals.data ?? []}
          feed={feed.data ?? []}
        />
      ) : null}
      <div className={s.cue}>
        <ScrollCue onClick={next} />
      </div>
    </div>
  );
}

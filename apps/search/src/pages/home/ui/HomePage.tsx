// [파일 설명] 첫 화면: 큰 제목과 검색칸, 아래로 스크롤하면 분류별 서가·장르·새 책·소식 장면이 이어집니다.
// crtTitle: 제목에 CRT 번짐 효과를 주는 클래스, ScrollCue: 마우스 모양 "다음 장면" 버튼
import { crtTitle, ScrollCue } from "@r0/ui";
// useQuery: 서버 데이터를 가져오고 캐시하는 훅. 불러오는 중·오류·데이터를 한 번에 돌려줍니다.
import { useQuery } from "@tanstack/react-query";

import { SearchBox } from "@/features/search-box";
import { keys, useApi } from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";

import * as s from "./home.css.ts";
import { ShelfScenes } from "./ShelfScenes.tsx";

export function HomePage() {
  // 빈 제목이면 사이트 이름("R0 도서관 검색")만 탭 제목이 됩니다.
  useDocumentTitle("");
  const api = useApi();
  // 많이 빌린 순으로 100권: 서가마다 대표 책 몇 권을 보여 주고, 전체 권수(total)와 분류별 권수(facets)도 함께 받습니다.
  const all = useQuery({
    queryKey: keys.shelves,
    queryFn: () => api.search({ size: 100, sort: "popular" }),
  });
  // 서가별 "지금 빌릴 수 있는 책" 권수는 위 100권이 아니라 전체 장서에서 세야 하므로, 대출 가능 조건으로 따로 묻고 분류별 권수만 씁니다(size: 1).
  const available = useQuery({
    // 스프레드(...)로 서가 키 뒤에 "available"을 덧붙여 다른 캐시로 둡니다.
    queryKey: [...keys.shelves, "available"],
    queryFn: () => api.search({ size: 1, available: true }),
  });
  // 새로 들어온 책과 도서관 소식. 네 요청은 서로 기다리지 않고 동시에 출발합니다(워터폴 없음).
  const arrivals = useQuery({ queryKey: keys.newArrivals, queryFn: () => api.newArrivals() });
  const feed = useQuery({ queryKey: keys.feed, queryFn: () => api.feed() });
  // 옵셔널 체이닝(?.): 아직 데이터가 없으면 에러 대신 undefined가 됩니다.
  const total = all.data?.total;

  // "다음 장면" 버튼: 화면 위쪽보다 아래에 있는 첫 장면으로 스크롤합니다.
  function next() {
    // data-scene 속성이 붙은 장면들을 모두 찾아 배열로 만듭니다(querySelectorAll은 배열이 아니라 [...]로 펼침).
    const scenes = [...document.querySelectorAll<HTMLElement>("[data-scene]")];
    // 화면 맨 위에서 8px보다 아래에 있는 첫 장면 = 다음에 볼 장면
    const target = scenes.find((el) => el.getBoundingClientRect().top > 8);
    // 사용자가 "동작 줄이기"를 켰으면 부드러운 스크롤 대신 바로 옮깁니다.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 찾지 못하면(마지막 장면) 아무것도 하지 않습니다(?.).
    target?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div className={s.page}>
      {/* aria-labelledby로 이 구역의 이름을 h1 글자로 정합니다. */}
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
        {/* role="status": 글자가 바뀌면(불러오는 중 → 장서 n권) 화면 낭독기가 하던 말을 끊지 않고 읽어 줍니다. */}
        <p className={s.status} role="status">
          {total === undefined
            ? "서가를 불러오는 중"
            : `장서 ${total}권 · 아래로 내려 서가를 둘러보세요`}
        </p>
      </section>
      {/* 데이터가 오기 전에는 장면을 그리지 않습니다. */}
      {all.data ? (
        <ShelfScenes
          books={all.data.items}
          facets={all.data.facets}
          // 아직 오지 않았으면 undefined를 넘겨 "빌릴 수 있는 책" 문구를 빼고 그립니다.
          availableFacets={available.data?.facets}
          // ?? 는 값이 null·undefined일 때만 오른쪽 값을 씁니다.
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

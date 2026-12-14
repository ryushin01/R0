// [파일 설명] 검색 결과 화면: 왼쪽 필터, 오른쪽 결과 목록과 쪽 이동. 조건은 모두 주소창에 남습니다.
// visuallyHidden: 화면에는 안 보이고 스크린리더만 읽는 글자를 만드는 스타일입니다.
import { visuallyHidden } from "@r0/ui";
// keepPreviousData: 조건을 바꿔 새 결과를 받는 동안 이전 결과를 그대로 보여 주어 화면이 깜빡이지 않게 합니다.
import { keepPreviousData, useQuery } from "@tanstack/react-query";
// useSearchParams: 주소창의 쿼리를 상태처럼 읽고 쓰는 React Router 훅입니다.
import { Link, useSearchParams } from "react-router";

import { BookRow } from "@/entities/book";
import { SearchBox } from "@/features/search-box";
import { errorMessage, keys, useApi } from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";

import { pageWindow, readState, type SearchState, writeState } from "../model/state.ts";
import { FilterPanel } from "./FilterPanel.tsx";
import * as s from "./search.css.ts";

const PAGE_SIZE = 12;

// 검색 상태를 useState에 따로 두지 않고 주소에서 매번 읽습니다. 그래서 상태가 두 군데로 갈라질 일이 없습니다.
export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const state = readState(params);
  const api = useApi();
  // 브라우저 탭 제목. 검색어가 있으면 넣어서 탭·방문 기록에서 구분되게 합니다.
  useDocumentTitle(state.q ? `“${state.q}” 검색` : "장서 검색");

  // useQuery: 서버 데이터를 받아 캐시에 두는 TanStack Query 훅. 같은 키로 다시 부르면 받아 둔 값을 먼저 보입니다.
  const query = useQuery({
    // 캐시 키를 주소 쿼리 글자로 삼아, 조건이 하나라도 다르면 다른 결과로 따로 보관합니다.
    queryKey: keys.search(params.toString()),
    queryFn: () =>
      api.search({
        // 빈 값은 undefined로 바꿔 요청에서 아예 빼 줍니다(서버가 "조건 없음"으로 읽음).
        q: state.q || undefined,
        kind: state.kind || undefined,
        kdc: state.kdc.length ? state.kdc : undefined,
        category: state.category || undefined,
        yearFrom: state.yearFrom || undefined,
        yearTo: state.yearTo || undefined,
        available: state.available || undefined,
        sort: state.sort,
        page: state.page,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  // 필터가 바뀌면 주소만 고칩니다. 주소가 바뀌면 화면이 다시 그려지고 새 조건으로 다시 검색합니다.
  const update = (next: SearchState) => setParams(writeState(next));
  // 전체 쪽 수. 결과가 0권이어도 1쪽으로 셉니다.
  const pages = query.data ? Math.max(1, Math.ceil(query.data.total / PAGE_SIZE)) : 1;
  // 쪽 이동 링크 주소: 다른 조건은 그대로 두고 쪽 번호만 바꿉니다.
  const pageHref = (page: number) => `?${writeState({ ...state, page }).toString()}`;
  // 주소의 쪽 번호가 마지막 쪽을 넘은 경우(옛 링크, 손으로 고친 주소). 책이 없는 것이 아니므로 안내를 따로 합니다.
  const beyondLast = Boolean(query.data && query.data.total > 0 && state.page > pages);
  // 검색어 말고 걸린 조건이 있는지. 있으면 빈 결과에서 필터만 지우는 링크를 보입니다.
  const filtered = Boolean(
    state.kind ||
    state.kdc.length ||
    state.category ||
    state.yearFrom ||
    state.yearTo ||
    state.available,
  );

  return (
    <div className={s.page}>
      <h1 className={s.heading}>장서 검색</h1>
      {/* key를 검색어로 주면 검색어가 바뀔 때(뒤로 가기 등) 입력칸을 새로 만들어 초기값을 다시 넣습니다. effect로 값을 맞추는 것보다 단순합니다. */}
      <SearchBox key={state.q} initial={state.q} />
      <div className={s.layout}>
        {/* aside: 본문 옆의 보조 영역. aria-label로 스크린리더가 "검색 필터"라고 읽어 줍니다. */}
        <aside className={s.filters} aria-label="검색 필터">
          {/* details/summary: 자바스크립트 없이 열고 닫히는 네이티브 요소. 좁은 화면에서 필터를 접을 때 씁니다. */}
          <details className={s.details} open>
            <summary className={s.summary}>필터 열고 닫기</summary>
            {/* 출판 연도가 바뀌면(주소로 들어오거나 "지우기") 연도 입력칸을 새로 만들어 값이 맞게 합니다. */}
            <FilterPanel
              key={`${state.yearFrom}-${state.yearTo}`}
              state={state}
              facets={query.data?.facets}
              onChange={update}
            />
          </details>
        </aside>
        <section aria-labelledby="result-title">
          <div className={s.resultHead}>
            {/* aria-live="polite": 결과 수가 바뀌면 스크린리더가 하던 말을 마친 뒤 읽어 줍니다. */}
            <h2 id="result-title" className={s.count} aria-live="polite">
              {query.isPending
                ? "찾는 중…"
                : query.data
                  ? `${state.q ? `“${state.q}” ` : ""}검색 결과 ${query.data.total}권${pages > 1 && !beyondLast ? ` · ${state.page}/${pages}쪽` : ""}`
                  : "검색 결과"}
            </h2>
          </div>
          {/* 검색 실패. role="alert"는 바로 읽히는 긴급 안내입니다. */}
          {query.error ? (
            <p className={s.empty} role="alert">
              {errorMessage(query.error, "검색하지 못했습니다.")}
            </p>
          ) : null}
          {beyondLast ? (
            <div className={s.empty}>
              <p>
                {state.page}쪽은 없습니다. 결과는 {pages}쪽까지 있습니다.
              </p>
              <p>
                <Link to={pageHref(pages)}>마지막 쪽으로 가기</Link>
              </p>
            </div>
          ) : null}
          {query.data && query.data.total === 0 ? (
            <div className={s.empty}>
              <p>조건에 맞는 책이 없습니다. 검색어를 줄이거나 필터를 지워 보세요.</p>
              <p>초성(예: ㅊㅅㅈㅇㅈ)이나 띄어쓰기 없이도 찾을 수 있습니다.</p>
              {/* 필터가 걸려 있을 때만: 검색어는 그대로 두고 필터만 지운 주소로 갑니다. */}
              {filtered ? (
                <p>
                  <Link
                    to={state.q ? `?${new URLSearchParams({ q: state.q }).toString()}` : "/search"}
                  >
                    필터 지우고 다시 찾기
                  </Link>
                </p>
              ) : null}
            </div>
          ) : null}
          <ul className={s.list}>
            {query.data?.items.map((book) => (
              <li key={book.id}>
                <BookRow book={book} />
              </li>
            ))}
          </ul>
          {pages > 1 ? (
            // 쪽 이동은 nav(탐색 영역)로 묶고 이름을 붙여, 스크린리더 사용자가 바로 찾아갈 수 있게 합니다.
            <nav className={s.pager} aria-label="결과 쪽 이동">
              {state.page > 1 ? (
                // 화살표만으로는 뜻이 없으므로 aria-label로 "이전 쪽"이라 읽게 합니다.
                <Link className={s.pageLink} to={pageHref(state.page - 1)} aria-label="이전 쪽">
                  ←
                </Link>
              ) : null}
              {pageWindow(state.page, pages).map((p, i) =>
                p === "gap" ? (
                  // 줄임표는 스크린리더에 읽힐 필요가 없어 aria-hidden으로 숨깁니다.
                  <span key={`gap-${String(i)}`} className={s.gap} aria-hidden="true">
                    …
                  </span>
                ) : (
                  <Link
                    key={p}
                    className={s.pageLink}
                    to={pageHref(p)}
                    // aria-current="page": 지금 보고 있는 쪽임을 스크린리더에 알립니다.
                    aria-current={p === state.page ? "page" : undefined}
                  >
                    {p}
                    {/* 화면에는 숫자만 보이고 스크린리더는 "3쪽"처럼 읽습니다. */}
                    <span className={visuallyHidden}>쪽</span>
                  </Link>
                ),
              )}
              {state.page < pages ? (
                <Link className={s.pageLink} to={pageHref(state.page + 1)} aria-label="다음 쪽">
                  →
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>
      </div>
    </div>
  );
}

import { visuallyHidden } from "@r0/ui";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";

import { BookRow } from "@/entities/book";
import { SearchBox } from "@/features/search-box";
import { ApiError, keys, useApi } from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";

import { pageWindow, readState, type SearchState, writeState } from "../model/state.ts";
import { FilterPanel } from "./FilterPanel.tsx";
import * as s from "./search.css.ts";

const PAGE_SIZE = 12;

/** 검색 결과: 왼쪽 필터, 오른쪽 결과 목록과 쪽 이동. 조건은 모두 주소창에 남는다. */
export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const state = readState(params);
  const api = useApi();
  useDocumentTitle(state.q ? `“${state.q}” 검색` : "장서 검색");

  const query = useQuery({
    queryKey: keys.search(params.toString()),
    queryFn: () =>
      api.search({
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

  const update = (next: SearchState) => setParams(writeState(next));
  const pages = query.data ? Math.max(1, Math.ceil(query.data.total / PAGE_SIZE)) : 1;
  const pageHref = (page: number) => `?${writeState({ ...state, page }).toString()}`;

  return (
    <div className={s.page}>
      <h1 className={s.heading}>장서 검색</h1>
      <SearchBox key={state.q} initial={state.q} />
      <div className={s.layout}>
        <aside className={s.filters} aria-label="검색 필터">
          <details className={s.details} open>
            <summary className={s.summary}>필터 열고 닫기</summary>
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
            <h2 id="result-title" className={s.count} aria-live="polite">
              {query.isPending
                ? "찾는 중…"
                : query.data
                  ? `${state.q ? `“${state.q}” ` : ""}검색 결과 ${query.data.total}권${pages > 1 ? ` · ${state.page}/${pages}쪽` : ""}`
                  : "검색 결과"}
            </h2>
          </div>
          {query.error ? (
            <p className={s.empty} role="alert">
              {query.error instanceof ApiError ? query.error.message : "검색하지 못했습니다."}
            </p>
          ) : null}
          {query.data && query.data.items.length === 0 ? (
            <div className={s.empty}>
              <p>조건에 맞는 책이 없습니다. 검색어를 줄이거나 필터를 지워 보세요.</p>
              <p>초성(예: ㅊㅅㅈㅇㅈ)이나 띄어쓰기 없이도 찾을 수 있습니다.</p>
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
            <nav className={s.pager} aria-label="결과 쪽 이동">
              {state.page > 1 ? (
                <Link className={s.pageLink} to={pageHref(state.page - 1)} aria-label="이전 쪽">
                  ←
                </Link>
              ) : null}
              {pageWindow(state.page, pages).map((p, i) =>
                p === "gap" ? (
                  <span key={`gap-${String(i)}`} className={s.gap} aria-hidden="true">
                    …
                  </span>
                ) : (
                  <Link
                    key={p}
                    className={s.pageLink}
                    to={pageHref(p)}
                    aria-current={p === state.page ? "page" : undefined}
                  >
                    {p}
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

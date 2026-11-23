// 검색 조건 ↔ 주소창(URL). 주소만 공유해도 같은 결과가 나온다.
import { type Kind, KINDS, type Sort, SORTS } from "@r0/domain";

/** 자료 유형 필터: 빈 값은 전체 */
export type KindFilter = Kind | "";

export interface SearchState {
  q: string;
  kind: KindFilter;
  kdc: string[];
  yearFrom: string;
  yearTo: string;
  available: boolean;
  sort: Sort;
  page: number;
}

const isSort = (v: string | null): v is Sort => v !== null && SORTS.some((s) => s === v);

export function readState(params: URLSearchParams): SearchState {
  const page = Number(params.get("page") ?? "1");
  return {
    q: params.get("q") ?? "",
    kind: KINDS.find((k) => k === params.get("kind")) ?? "",
    kdc: params.getAll("kdc").filter((k) => /^\d00$/.test(k)),
    yearFrom: params.get("yearFrom") ?? "",
    yearTo: params.get("yearTo") ?? "",
    available: params.get("available") === "1",
    sort: readSort(params),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

function readSort(params: URLSearchParams): Sort {
  const v = params.get("sort");
  return isSort(v) ? v : "relevance";
}

export function writeState(state: SearchState): URLSearchParams {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.kind) p.set("kind", state.kind);
  for (const k of state.kdc) p.append("kdc", k);
  if (state.yearFrom) p.set("yearFrom", state.yearFrom);
  if (state.yearTo) p.set("yearTo", state.yearTo);
  if (state.available) p.set("available", "1");
  if (state.sort !== "relevance") p.set("sort", state.sort);
  if (state.page > 1) p.set("page", String(state.page));
  return p;
}

export const SORT_LABELS: Record<Sort, string> = {
  relevance: "정확도순",
  popular: "많이 빌린 순",
  newest: "최신 출판순",
  oldest: "오래된 출판순",
  title: "제목순",
};

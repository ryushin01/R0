// 검색 조건 ↔ 주소창(URL). 주소만 공유해도 같은 결과가 나온다.
import { type Kind, KINDS, type Sort, SORTS } from "@r0/domain";

/** 자료 유형 필터: 빈 값은 전체 */
export type KindFilter = Kind | "";

export interface SearchState {
  q: string;
  kind: KindFilter;
  kdc: string[];
  /** 분야(장르): 빈 값은 전체 */
  category: string;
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
    category: (params.get("category") ?? "").trim().slice(0, 40),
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
  if (state.category) p.set("category", state.category);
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

/**
 * 쪽 이동에 보일 쪽 번호. 처음·끝 쪽과 지금 쪽 앞뒤 두 쪽만 보이고, 사이는 "gap"(…)으로 줄인다.
 * 예) 39쪽 중 10쪽 → 1 … 8 9 10 11 12 … 39
 */
export function pageWindow(current: number, total: number): (number | "gap")[] {
  const near = new Set([1, total]);
  for (let p = current - 2; p <= current + 2; p += 1) if (p >= 1 && p <= total) near.add(p);
  const sorted = [...near].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  for (const [i, p] of sorted.entries()) {
    const prev = sorted[i - 1];
    if (prev !== undefined && p - prev > 1) out.push(p - prev === 2 ? p - 1 : "gap");
    out.push(p);
  }
  return out;
}

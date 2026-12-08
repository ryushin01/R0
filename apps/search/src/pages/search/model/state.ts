// [파일 설명] 검색 조건 ↔ 주소창(URL) 바꾸기. 조건을 모두 주소에 담으므로 주소만 공유해도 같은 결과가 나오고, 뒤로 가기도 그대로 동작합니다.
// Kind(자료 유형)·Sort(정렬)의 허용 값 목록과 타입은 서버와 같은 계약(@r0/domain)에서 가져옵니다.
import { type Kind, KINDS, type Sort, SORTS } from "@r0/domain";

// 자료 유형 필터: 빈 문자열("")은 "전체"를 뜻합니다. 유니언 타입(A | B)으로 둘 중 하나만 들어오게 막습니다.
export type KindFilter = Kind | "";

// 화면이 다루는 검색 조건 한 벌. 주소창의 글자를 이 모양으로 읽고, 바꿀 때는 다시 글자로 씁니다.
export interface SearchState {
  q: string;
  kind: KindFilter;
  kdc: string[];
  category: string;
  yearFrom: string;
  yearTo: string;
  available: boolean;
  sort: Sort;
  page: number;
}

// 타입 가드(v is Sort): true를 돌려주면 그 뒤로 TypeScript가 v를 Sort로 다룹니다. as 단언 없이 안전하게 좁히는 방법입니다.
const isSort = (v: string | null): v is Sort => v !== null && SORTS.some((s) => s === v);

// 주소의 쿼리(?q=…&kind=…)를 읽어 검색 조건으로 바꿉니다. 사용자가 주소를 마음대로 고칠 수 있으므로 값마다 확인합니다.
export function readState(params: URLSearchParams): SearchState {
  // page가 숫자가 아니면 NaN이 되므로 아래에서 1로 되돌립니다.
  const page = Number(params.get("page") ?? "1");
  return {
    q: params.get("q") ?? "",
    // 허용 목록에 있는 값만 받고, 없으면 전체("")
    kind: KINDS.find((k) => k === params.get("kind")) ?? "",
    // KDC 대분류는 "000"~"900" 꼴만 받습니다(getAll: 같은 이름이 여러 번 나오면 모두).
    kdc: params.getAll("kdc").filter((k) => /^\d00$/.test(k)),
    // 분야 이름은 앞뒤 공백을 자르고 40자까지만 씁니다(지나치게 긴 주소 방어).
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

// 반대 방향: 검색 조건을 주소 쿼리로 씁니다. 기본값과 같은 조건은 빼서 주소를 짧게 유지합니다.
export function writeState(state: SearchState): URLSearchParams {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.kind) p.set("kind", state.kind);
  // append: 같은 이름(kdc)을 여러 번 붙여 여러 분류를 함께 고릅니다.
  for (const k of state.kdc) p.append("kdc", k);
  if (state.category) p.set("category", state.category);
  if (state.yearFrom) p.set("yearFrom", state.yearFrom);
  if (state.yearTo) p.set("yearTo", state.yearTo);
  if (state.available) p.set("available", "1");
  if (state.sort !== "relevance") p.set("sort", state.sort);
  if (state.page > 1) p.set("page", String(state.page));
  return p;
}

// Record<Sort, string>: 모든 정렬 값에 문구가 있는지 TypeScript가 확인합니다(정렬을 늘리고 문구를 빠뜨리면 빌드 오류).
export const SORT_LABELS: Record<Sort, string> = {
  relevance: "정확도순",
  popular: "많이 빌린 순",
  newest: "최신 출판순",
  oldest: "오래된 출판순",
  title: "제목순",
};

// 쪽 이동에 보일 쪽 번호. 처음·끝 쪽과 지금 쪽 앞뒤 두 쪽만 보이고, 사이는 "gap"(…)으로 줄입니다.
// 예) 39쪽 중 10쪽 → 1 … 8 9 10 11 12 … 39
export function pageWindow(current: number, total: number): (number | "gap")[] {
  // Set은 같은 값을 한 번만 담으므로, 1·끝 쪽과 가까운 쪽이 겹쳐도 한 번씩만 남습니다.
  const near = new Set([1, total]);
  for (let p = current - 2; p <= current + 2; p += 1) if (p >= 1 && p <= total) near.add(p);
  const sorted = [...near].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  // entries()는 [순번, 값] 쌍을 돌려줍니다. 앞 쪽(prev)과 견주려고 순번을 씁니다.
  for (const [i, p] of sorted.entries()) {
    const prev = sorted[i - 1];
    // 사이가 한 쪽뿐이면(예: 1과 3) "…" 대신 그 쪽(2)을 보입니다. "…"이 숫자 하나보다 쓸모없기 때문입니다.
    if (prev !== undefined && p - prev > 1) out.push(p - prev === 2 ? p - 1 : "gap");
    out.push(p);
  }
  return out;
}

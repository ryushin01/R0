import { describe, expect, it } from "vitest";

import { pageWindow, readState, writeState } from "./state.ts";

describe("검색 조건 ↔ 주소창", () => {
  it("주소에서 읽은 조건을 다시 쓰면 같은 주소가 된다", () => {
    const params = new URLSearchParams(
      "q=한강&kdc=800&kdc=900&yearFrom=2000&available=1&sort=newest&page=2",
    );
    expect(writeState(readState(params)).toString()).toBe(params.toString());
  });

  it("자료 유형을 주소에 남기고, 모르는 값은 전체로 읽는다", () => {
    const params = new URLSearchParams("q=아이유&kind=music");
    expect(readState(params).kind).toBe("music");
    expect(writeState(readState(params)).toString()).toBe(params.toString());
    expect(readState(new URLSearchParams("kind=film")).kind).toBe("");
  });

  it("분야(장르)를 주소에 남긴다", () => {
    const params = new URLSearchParams("category=추리소설");
    expect(readState(params).category).toBe("추리소설");
    expect(writeState(readState(params)).toString()).toBe(params.toString());
  });

  it("잘못된 값은 기본값으로 바꾼다", () => {
    const state = readState(new URLSearchParams("kdc=abc&sort=evil&page=-3"));
    expect(state).toMatchObject({ kdc: [], sort: "relevance", page: 1 });
  });
});

describe("쪽 이동 번호", () => {
  it("쪽이 많으면 처음·끝과 지금 쪽 근처만 보이고 사이를 줄인다", () => {
    expect(pageWindow(10, 39)).toEqual([1, "gap", 8, 9, 10, 11, 12, "gap", 39]);
    expect(pageWindow(1, 39)).toEqual([1, 2, 3, "gap", 39]);
    expect(pageWindow(39, 39)).toEqual([1, "gap", 37, 38, 39]);
  });

  it("한 쪽만 비면 줄임표 대신 그 쪽을 보인다", () => {
    expect(pageWindow(4, 39)).toEqual([1, 2, 3, 4, 5, 6, "gap", 39]);
    expect(pageWindow(2, 4)).toEqual([1, 2, 3, 4]);
  });
});

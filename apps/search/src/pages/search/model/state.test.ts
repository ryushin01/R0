import { describe, expect, it } from "vitest";

import { readState, writeState } from "./state.ts";

describe("검색 조건 ↔ 주소창", () => {
  it("주소에서 읽은 조건을 다시 쓰면 같은 주소가 된다", () => {
    const params = new URLSearchParams(
      "q=한강&kdc=800&kdc=900&yearFrom=2000&available=1&sort=newest&page=2",
    );
    expect(writeState(readState(params)).toString()).toBe(params.toString());
  });

  it("잘못된 값은 기본값으로 바꾼다", () => {
    const state = readState(new URLSearchParams("kdc=abc&sort=evil&page=-3"));
    expect(state).toMatchObject({ kdc: [], sort: "relevance", page: 1 });
  });
});

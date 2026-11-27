import { describe, expect, it } from "vitest";

import { searchInputFromQuery } from "./router.ts";

describe("검색 주소 쿼리 → 검색 조건", () => {
  it("자료 유형(kind)을 넘긴다", () => {
    expect(searchInputFromQuery(new URLSearchParams("kind=music")).kind).toBe("music");
  });

  it("알 수 없는 자료 유형은 버린다", () => {
    expect(searchInputFromQuery(new URLSearchParams("kind=video")).kind).toBeUndefined();
  });

  it("분야(category)를 넘긴다", () => {
    expect(searchInputFromQuery(new URLSearchParams("category=추리소설")).category).toBe(
      "추리소설",
    );
  });
});

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithBackend } from "@/shared/lib/test-utils.tsx";

import { SearchPage } from "./SearchPage.tsx";

const facets = { kdc: [], decades: [], categories: [] };
// 한 쪽에 12권씩이라 13권이면 2쪽까지 있습니다.
const beyondLastPage = { items: [], total: 13, page: 9, size: 12, facets };
const nothingFound = { items: [], total: 0, page: 1, size: 12, facets };

describe("검색 결과 화면", () => {
  it("쪽 번호가 마지막 쪽을 넘으면 '책이 없다'고 하지 않고 마지막 쪽으로 가는 링크를 준다", async () => {
    renderWithBackend(
      <SearchPage />,
      { "GET /api/books": () => [200, beyondLastPage] },
      "/search?q=소설&page=9",
    );
    expect(await screen.findByRole("heading", { name: /검색 결과 13권/ })).toBeInTheDocument();
    expect(screen.queryByText(/조건에 맞는 책이 없습니다/)).not.toBeInTheDocument();
    expect(screen.getByText("9쪽은 없습니다. 결과는 2쪽까지 있습니다.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "마지막 쪽으로 가기" })).toHaveAttribute(
      "href",
      "/search?q=%EC%86%8C%EC%84%A4&page=2",
    );
  });

  it("필터를 건 검색이 0권이면 검색어는 두고 필터만 지우는 링크를 준다", async () => {
    renderWithBackend(
      <SearchPage />,
      { "GET /api/books": () => [200, nothingFound] },
      "/search?q=소설&kind=music&available=1",
    );
    expect(await screen.findByText(/조건에 맞는 책이 없습니다/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "필터 지우고 다시 찾기" })).toHaveAttribute(
      "href",
      "/search?q=%EC%86%8C%EC%84%A4",
    );
  });

  it("필터 없이 0권이면 지울 필터가 없으므로 링크를 보이지 않는다", async () => {
    renderWithBackend(
      <SearchPage />,
      { "GET /api/books": () => [200, nothingFound] },
      "/search?q=없는책",
    );
    expect(await screen.findByText(/조건에 맞는 책이 없습니다/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "필터 지우고 다시 찾기" })).not.toBeInTheDocument();
  });
});

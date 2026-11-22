import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { SearchState } from "../model/state.ts";
import { FilterPanel } from "./FilterPanel.tsx";

const state: SearchState = {
  q: "",
  kind: "",
  kdc: [],
  yearFrom: "",
  yearTo: "",
  available: false,
  sort: "relevance",
  page: 3,
};
const facets = { kdc: [{ code: "800", count: 80 }], decades: [{ decade: 2010, count: 12 }] };

describe("검색 필터", () => {
  it("분류를 고르면 첫 쪽부터 다시 찾는다", async () => {
    const onChange = vi.fn();
    render(<FilterPanel state={state} facets={facets} onChange={onChange} />);
    await userEvent.click(screen.getByRole("checkbox", { name: /800 문학/ }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ kdc: ["800"], page: 1 }));
  });

  it("연도가 거꾸로면 오류를 알리고 적용하지 않는다", async () => {
    const onChange = vi.fn();
    render(<FilterPanel state={state} facets={facets} onChange={onChange} />);
    await userEvent.type(screen.getByRole("textbox", { name: "부터" }), "2020");
    await userEvent.type(screen.getByRole("textbox", { name: "까지" }), "2000");
    await userEvent.click(screen.getByRole("button", { name: "적용" }));
    expect(screen.getByRole("alert")).toHaveTextContent("시작 연도가 끝 연도보다 늦습니다.");
    expect(screen.getByRole("textbox", { name: "부터" })).toHaveAttribute("aria-invalid", "true");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("연대 버튼은 눌림 상태를 알린다", async () => {
    const onChange = vi.fn();
    render(
      <FilterPanel
        state={{ ...state, yearFrom: "2010", yearTo: "2019" }}
        facets={facets}
        onChange={onChange}
      />,
    );
    expect(screen.getByRole("button", { name: /2010년대/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

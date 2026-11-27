import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { readSidebarWidth, SIDEBAR_WIDTH_KEY, useSidebarWidth } from "./sidebar-width.ts";

afterEach(() => window.localStorage.clear());

describe("사이드바 폭 저장", () => {
  it("정한 폭을 브라우저에 남기고 다시 열면 그 폭으로 시작한다", () => {
    const first = renderHook(() => useSidebarWidth());
    expect(first.result.current[0]).toBe(232);
    act(() => first.result.current[1](300));
    expect(window.localStorage.getItem(SIDEBAR_WIDTH_KEY)).toBe("300");
    first.unmount();
    const again = renderHook(() => useSidebarWidth());
    expect(again.result.current[0]).toBe(300);
  });

  it("기본 폭으로 돌아가면 저장한 값을 지운다", () => {
    const { result } = renderHook(() => useSidebarWidth());
    act(() => result.current[1](300));
    act(() => result.current[1](232));
    expect(window.localStorage.getItem(SIDEBAR_WIDTH_KEY)).toBeNull();
  });

  it("망가진 값은 기본 폭으로, 범위 밖은 최소·최대로 읽는다", () => {
    window.localStorage.setItem(SIDEBAR_WIDTH_KEY, "abc");
    expect(readSidebarWidth(window.localStorage)).toBe(232);
    window.localStorage.setItem(SIDEBAR_WIDTH_KEY, "9999");
    expect(readSidebarWidth(window.localStorage)).toBe(360);
    window.localStorage.setItem(SIDEBAR_WIDTH_KEY, "20");
    expect(readSidebarWidth(window.localStorage)).toBe(184);
    expect(readSidebarWidth(undefined)).toBe(232);
  });
});

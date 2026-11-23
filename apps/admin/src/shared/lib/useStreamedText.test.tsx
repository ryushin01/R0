import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useStreamedText } from "./useStreamedText.ts";

function mockMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: reduce && query.includes("prefers-reduced-motion"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })),
  );
}

describe("useStreamedText", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("켜면 빈 글에서 시작해 조금씩 늘다가 전체가 된다", async () => {
    mockMotion(false);
    const { result } = renderHook(() => useStreamedText("확인했습니다. 감사합니다!", true));
    expect(result.current).toBe("");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60);
    });
    expect(result.current.length).toBeGreaterThan(0);
    expect(result.current.length).toBeLessThan("확인했습니다. 감사합니다!".length);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(result.current).toBe("확인했습니다. 감사합니다!");
  });

  it("끄면 처음부터 전체 글이다", () => {
    mockMotion(false);
    const { result } = renderHook(() => useStreamedText("전체 글", false));
    expect(result.current).toBe("전체 글");
  });

  it("동작 줄이기가 켜져 있으면 바로 전체 글이다", () => {
    mockMotion(true);
    const { result } = renderHook(() => useStreamedText("전체 글", true));
    expect(result.current).toBe("전체 글");
  });
});

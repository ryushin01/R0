import { describe, expect, it } from "vitest";

import { dueLabel, formatDate, formatShortDate, pad } from "./format.ts";

describe("반납 예정일 표시", () => {
  const now = new Date("2026-11-22T03:00:00Z");
  it("남은 날, 당일, 연체를 구분한다", () => {
    expect(dueLabel("2026-11-24T14:59:59Z", now)).toBe("D-2");
    expect(dueLabel("2026-11-22T14:59:59Z", now)).toBe("D-DAY");
    expect(dueLabel("2026-11-19T14:59:59Z", now)).toBe("3일 연체");
  });
});

describe("날짜·숫자 표시", () => {
  it("한국 시각 기준으로 날짜를 쓰고, 숫자 앞을 0으로 채운다", () => {
    // UTC 11월 21일 오후 3시는 한국 시각으로 11월 22일 0시다.
    expect(formatDate("2026-11-21T15:00:00Z")).toBe("2026년 11월 22일");
    expect(formatShortDate("2026-11-21T15:00:00Z")).toBe("11. 22.");
    expect(pad(3)).toBe("03");
    expect(pad(7, 3)).toBe("007");
  });
});

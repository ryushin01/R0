import { describe, expect, it } from "vitest";

import { dueLabel } from "./format.ts";

describe("반납 예정일 표시", () => {
  const now = new Date("2026-11-22T03:00:00Z");
  it("남은 날, 당일, 연체를 구분한다", () => {
    expect(dueLabel("2026-11-24T14:59:59Z", now)).toBe("D-2");
    expect(dueLabel("2026-11-22T14:59:59Z", now)).toBe("D-DAY");
    expect(dueLabel("2026-11-19T14:59:59Z", now)).toBe("3일 연체");
  });
});

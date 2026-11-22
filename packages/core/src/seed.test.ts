import { describe, expect, it } from "vitest";

import { literal } from "./seed.ts";

describe("시드 SQL 리터럴", () => {
  it("작은따옴표를 겹쳐 쓰고 날짜·null·숫자를 바꾼다", () => {
    expect(literal("It's 'R0'")).toBe("'It''s ''R0'''");
    expect(literal(null)).toBe("null");
    expect(literal(42)).toBe("42");
    expect(literal(new Date("2026-01-01T00:00:00Z"))).toBe(
      "'2026-01-01T00:00:00.000Z'::timestamptz",
    );
    expect(() => literal(Number.NaN)).toThrow();
    expect(() => literal({})).toThrow();
  });
});

import { describe, expect, it } from "vitest";

import { coverDesign, coverHash } from "./cover.ts";
import { snapshotBooks } from "./snapshot/index.ts";

describe("생성 표지", () => {
  it("해시는 앱(Dart)과 맞춘 고정 값을 낸다", () => {
    expect(coverHash("")).toBe(0x811c9dc5);
    expect(coverHash("a")).toBe(0xe40c292c);
    expect(coverHash("9788936433598")).toBe(4079541901);
    expect(coverHash("한국소설")).toBe(2152135018);
    // apps/mobile/test/cover_design_test.dart와 같은 기준 값
    expect(coverDesign({ seed: "9788936433598", kdc: "800", category: "한국소설" })).toEqual({
      hue: 180,
      accentHue: 350,
      pattern: "waves",
      variant: 2,
      angle: 0,
    });
    expect(coverDesign({ seed: "0190295400712", kdc: "600", category: "가요" })).toEqual({
      hue: 326,
      accentHue: 148,
      pattern: "waves",
      variant: 2,
      angle: 0,
    });
  });

  it("같은 분야는 바탕색이 같고, 분야가 다르면 대개 다르다", () => {
    const a = coverDesign({ seed: "1", kdc: "800", category: "추리소설" });
    const b = coverDesign({ seed: "2", kdc: "800", category: "추리소설" });
    const c = coverDesign({ seed: "1", kdc: "800", category: "SF소설" });
    expect(a.hue).toBe(b.hue);
    expect(a.hue).not.toBe(c.hue);
  });

  it("장서 전체에서 같은 분야 안의 책들도 표지 모양이 거의 겹치지 않는다", () => {
    const seen = new Set<string>();
    for (const book of snapshotBooks) {
      const d = coverDesign({ seed: book.isbn13, kdc: book.kdc, category: book.category });
      seen.add(`${book.category}|${d.pattern}|${d.variant}|${d.angle}|${d.accentHue}`);
    }
    // 제목·저자 글자가 더해지므로 모양이 같아도 구별되지만, 모양만으로도 99% 이상 다르다.
    expect(seen.size / snapshotBooks.length).toBeGreaterThan(0.99);
  });

  it("분류가 목록에 없으면 기본 색을 쓴다", () => {
    expect(coverDesign({ seed: "x", kdc: "999" }).hue).toBe(195);
  });
});

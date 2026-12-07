import { describe, expect, it } from "vitest";

import { yes24ProductUrl } from "./cover.ts";
import { callNumber, initialConsonant, KDC_CLASSES, kdcClass } from "./kdc.ts";
import { kindLabels } from "./kind.ts";
import { daysLeft, dueDate, overdueDays, renewBlockReason, RULES } from "./rules.ts";
import { clientEventSchema, parseJson, serverEventSchema, sourceLabel } from "./schemas.ts";
import { holdingBooks, snapshotBooks } from "./snapshot/index.ts";

describe("분류·청구기호", () => {
  it("한글 첫소리를 뽑고 청구기호를 만든다", () => {
    expect(initialConsonant("채")).toBe("ㅊ");
    expect(initialConsonant("A")).toBe("A");
    expect(callNumber("800", "한국소설", "한강", "채식주의자")).toBe("813.7-한강ㅊ");
    expect(kdcClass("400").name).toBe("자연과학");
  });
});

describe("표지", () => {
  it("YES24 표지 주소에서 상품 주소를 만든다", () => {
    expect(yes24ProductUrl("https://image.yes24.com/goods/108422348/L")).toBe(
      "https://www.yes24.com/product/goods/108422348",
    );
    expect(yes24ProductUrl("https://example.com/goods/1/L")).toBeNull();
    expect(yes24ProductUrl(null)).toBeNull();
  });

  it("스냅숏 책의 대부분은 YES24 표지 주소를 가진다", () => {
    const withCover = snapshotBooks.filter((b) =>
      b.coverUrl?.startsWith("https://image.yes24.com/"),
    );
    expect(withCover.length).toBeGreaterThanOrEqual(100);
    expect(withCover.every((b) => b.coverCredit?.startsWith("표지: YES24"))).toBe(true);
  });
});

describe("이용 규칙", () => {
  it("반납 예정일은 14일 뒤 한국 시각 자정 직전이다", () => {
    const due = dueDate(new Date("2026-11-20T03:00:00Z"));
    expect(due.toISOString()).toBe("2026-12-04T14:59:59.000Z");
  });

  it("연체 일수와 남은 날을 센다", () => {
    const due = new Date("2026-12-04T14:59:59Z");
    expect(overdueDays(due, new Date("2026-12-04T10:00:00Z"))).toBe(0);
    expect(overdueDays(due, new Date("2026-12-06T10:00:00Z"))).toBe(2);
    expect(daysLeft(due, new Date("2026-12-01T15:00:00Z"))).toBe(2);
  });
});

describe("실시간 메시지 검증(zod/mini)", () => {
  it("형식이 맞는 이벤트만 받는다", () => {
    expect(
      parseJson(clientEventSchema, '{"type":"message.send","body":"안녕하세요"}'),
    ).toMatchObject({ type: "message.send", imageUrl: null });
    expect(parseJson(clientEventSchema, '{"type":"message.send"}')).toBeNull();
    expect(parseJson(clientEventSchema, "not json")).toBeNull();
    expect(parseJson(serverEventSchema, '{"type":"pong"}')).toEqual({ type: "pong" });
  });
});

describe("자료 유형", () => {
  it("도서와 음반의 화면 용어가 다르다", () => {
    expect(kindLabels("book")).toMatchObject({ creator: "저자", maker: "출판사", code: "ISBN" });
    expect(kindLabels("music")).toMatchObject({
      creator: "아티스트",
      maker: "발매사",
      code: "바코드",
    });
  });
});

describe("스냅숏", () => {
  it("장서가 KDC 주류 열 가지를 모두 채우고 판타지·SF·라이트노벨·음반이 있다", () => {
    for (const k of KDC_CLASSES) {
      expect(
        holdingBooks.some((b) => b.kdc === k.code),
        `KDC ${k.code}`,
      ).toBe(true);
    }
    for (const category of ["판타지소설", "SF소설", "라이트노벨"]) {
      expect(
        holdingBooks.filter((b) => b.category === category).length,
        category,
      ).toBeGreaterThanOrEqual(5);
    }
    const music = holdingBooks.filter((b) => b.kind === "music");
    expect(music.length).toBeGreaterThanOrEqual(8);
    expect(music.every((b) => b.kdc === "600" && /^\d{13}$/.test(b.isbn13))).toBe(true);
  });

  it("장서 확대: 추리소설·판타지·SF·라이트노벨을 크게 늘리고 음반은 MusicBrainz(CC0) 서지를 쓴다", () => {
    for (const category of ["추리소설", "판타지소설", "SF소설", "라이트노벨"]) {
      expect(
        holdingBooks.filter((b) => b.category === category).length,
        category,
      ).toBeGreaterThanOrEqual(20);
    }
    expect(holdingBooks.length).toBeGreaterThanOrEqual(450);
    const fromMusicBrainz = holdingBooks.filter((b) => b.source === "musicbrainz");
    expect(fromMusicBrainz.length).toBeGreaterThanOrEqual(50);
    expect(
      fromMusicBrainz.every(
        (b) => b.kind === "music" && b.sourceUrl?.startsWith("https://musicbrainz.org/release/"),
      ),
    ).toBe(true);
  });

  it("마크툽(MAKTUB)의 Red Moon : To You My Light를 장서로 가진다", () => {
    const album = holdingBooks.find((b) => b.title === "Red Moon: To You My Light");
    expect(album).toMatchObject({
      kind: "music",
      author: "마크툽",
      isbn13: "0190295400712",
      publisher: "MAKTUB Company",
      pubYear: 2019,
      source: "musicbrainz",
    });
  });

  it("서지 출처 이름을 화면 문구로 바꾼다", () => {
    expect(sourceLabel("musicbrainz")).toBe("MusicBrainz (CC0)");
    expect(sourceLabel("openlibrary")).toBe("Open Library (CC0)");
  });

  it("서지 정보만 담고 ISBN이 겹치지 않는다", () => {
    const isbns = snapshotBooks.map((b) => b.isbn13);
    expect(new Set(isbns).size).toBe(isbns.length);
    expect(snapshotBooks.length).toBeGreaterThan(80);
    for (const b of snapshotBooks) expect(Object.keys(b)).not.toContain("description");
  });
});

describe("연장할 수 없는 까닭", () => {
  const loan = { returnedAt: null, overdueDays: 0, renewCount: 0, reserved: false };
  it("반납·연체·연장 횟수·예약 순서로 까닭을 알려 주고, 없으면 null", () => {
    expect(renewBlockReason(loan)).toBeNull();
    expect(renewBlockReason({ ...loan, returnedAt: "2026-11-01T00:00:00Z" })).toMatch(/반납/);
    expect(renewBlockReason({ ...loan, overdueDays: 2 })).toMatch(/연체/);
    expect(renewBlockReason({ ...loan, renewCount: RULES.maxRenewals })).toMatch(/번까지/);
    expect(renewBlockReason({ ...loan, reserved: true })).toMatch(/예약/);
  });
});

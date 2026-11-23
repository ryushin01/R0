import { describe, expect, it } from "vitest";

import {
  buildRss,
  demoNotices,
  libraryFeedItems,
  RECENT_ARRIVAL_COUNT,
  rfc822,
  xmlEscape,
} from "./feed.ts";

const now = new Date("2026-11-23T09:00:00Z");
const recent = Array.from({ length: RECENT_ARRIVAL_COUNT }, (_, i) => ({
  isbn13: `97800000000${i}`,
  title: `책 ${i + 1} & <제목>`,
  author: "저자",
  publisher: "출판사",
  pubYear: 2020 + i,
}));

describe("xmlEscape", () => {
  it("XML 예약 문자를 바꾸고 쓸 수 없는 제어 문자는 지운다", () => {
    expect(xmlEscape(`a & b < c > "d" 'e'`)).toBe(
      "a &amp; b &lt; c &gt; &quot;d&quot; &apos;e&apos;",
    );
    expect(xmlEscape("가\u0000나\u000B다\n라")).toBe("가나다\n라");
  });
});

describe("libraryFeedItems", () => {
  const items = libraryFeedItems({ siteUrl: "https://example.test/", now, recent });

  it("공지·행사와 신착 도서가 모두 들어 있고 최신순이다", () => {
    expect(items).toHaveLength(demoNotices.length + recent.length);
    for (let i = 1; i < items.length; i += 1) {
      expect(items[i - 1]?.pubDate.getTime()).toBeGreaterThanOrEqual(
        items[i]?.pubDate.getTime() ?? 0,
      );
    }
  });

  it("주소는 절대 주소이고 guid는 겹치지 않으며 주소가 아니다", () => {
    for (const item of items)
      expect(item.link).toMatch(/^https:\/\/example\.test\/(#news|books\/\d+)$/);
    const guids = items.map((i) => i.guid);
    expect(new Set(guids).size).toBe(guids.length);
    for (const g of guids) expect(g).not.toMatch(/^https?:/);
  });

  it("신착 도서는 시드와 같은 규칙(2일 간격)으로 날짜가 정해진다", () => {
    const newest = items.find((i) => i.guid === `r0-arrival-${recent.at(-1)?.isbn13}`);
    expect(newest?.pubDate.toISOString()).toBe("2026-11-21T09:00:00.000Z");
  });
});

describe("buildRss", () => {
  const xml = buildRss(
    {
      title: "R0 도서관",
      link: "https://example.test/",
      description: "소식 & 신착",
      selfUrl: "https://example.test/feed.xml",
      lastBuildDate: now,
    },
    libraryFeedItems({ siteUrl: "https://example.test", now, recent }),
  );

  it("RSS 2.0 필수 요소와 자기 주소 링크가 있다", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
    expect(xml).toContain("<language>ko</language>");
    expect(xml).toContain(`<lastBuildDate>${rfc822(now)}</lastBuildDate>`);
    expect(xml).toContain(
      '<atom:link href="https://example.test/feed.xml" rel="self" type="application/rss+xml"/>',
    );
  });

  it("항목마다 title·link·guid·pubDate·description이 있고 글자는 이스케이프된다", () => {
    const count = (tag: string) => xml.split(`<${tag}>`).length - 1;
    expect(count("item")).toBe(demoNotices.length + recent.length);
    for (const tag of ["title", "link", "pubDate", "description"]) {
      expect(count(tag)).toBeGreaterThanOrEqual(demoNotices.length + recent.length);
    }
    expect(xml.split('<guid isPermaLink="false">').length - 1).toBe(
      demoNotices.length + recent.length,
    );
    expect(xml).toContain("새로 들어온 책 · 책 1 &amp; &lt;제목&gt;");
    expect(xml).not.toContain("책 1 & <제목>");
  });
});

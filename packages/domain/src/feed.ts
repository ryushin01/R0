// 도서관 소식·신착 도서를 RSS 2.0 피드로 만드는 순수 함수와 데모 소식 원본.
// 서버·브라우저·빌드 스크립트가 같은 코드를 쓰므로 Node 전용 API를 쓰지 않는다.
import { RULES } from "./rules.ts";

/** 데모 장서에서 가장 최근에 들인 신착 도서 수(시드와 피드가 함께 쓴다) */
export const RECENT_ARRIVAL_COUNT = 6;

const DAY = 86_400_000;
const HOUR = 3_600_000;

export interface DemoNotice {
  kind: "notice" | "event";
  title: string;
  body: string;
  /** 시드를 만든 시각보다 며칠 전 소식으로 둘지 */
  daysAgo: number;
}

/** 데모 소식 원본. 시드(PGlite)와 RSS 피드가 같은 글을 쓴다. */
export const demoNotices: readonly DemoNotice[] = [
  {
    kind: "notice",
    title: "12월 정기 휴관 안내",
    body: "매월 마지막 월요일은 서가 정리를 위해 쉽니다. 무인 반납함은 그대로 열려 있습니다.",
    daysAgo: 1,
  },
  {
    kind: "event",
    title: "겨울 밤 낭독회 · 한국 단편 다시 읽기",
    body: "1층 문학 자료실에서 매주 목요일 저녁 7시에 짧은 소설 한 편을 함께 읽습니다. 신청은 사서에게 메시지로 남겨 주세요.",
    daysAgo: 4,
  },
  {
    kind: "notice",
    title: "예약 도서 보관 기간 3일",
    body: `예약한 책이 돌아오면 ${RULES.holdDays}일 동안 대출 데스크에 보관합니다. 기간이 지나면 다음 예약자에게 넘어갑니다.`,
    daysAgo: 9,
  },
  {
    kind: "event",
    title: "서가 산책 · 분류 번호로 길 찾기",
    body: "KDC 000부터 900까지 서가를 따라 걸으며 청구기호 읽는 법을 배웁니다. 매월 둘째 토요일 오전 11시.",
    daysAgo: 15,
  },
];

export interface RssChannel {
  title: string;
  /** 사이트 대표 주소(절대 주소) */
  link: string;
  description: string;
  /** 이 피드 자신의 주소(절대 주소) */
  selfUrl: string;
  language?: string;
  lastBuildDate: Date;
}

export interface RssItem {
  title: string;
  /** 항목 주소(절대 주소) */
  link: string;
  /** 바뀌지 않는 고유 식별자(주소가 아님) */
  guid: string;
  pubDate: Date;
  /** 순수 글자. HTML을 넣지 않는다. */
  description: string;
  category?: string;
}

// XML 1.0에서 쓸 수 없는 제어 문자(탭·줄바꿈·캐리지 리턴만 허용)를 지운다.
function stripInvalidXml(value: string): string {
  let out = "";
  // for…of는 글자를 코드 포인트 단위로 돌아, 이모지처럼 두 칸(서로게이트 쌍)인 글자도 쪼개지 않습니다.
  for (const ch of value) {
    const c = ch.codePointAt(0) ?? 0;
    const invalid =
      (c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0d) || c === 0xfffe || c === 0xffff;
    if (!invalid) out += ch;
  }
  return out;
}

// XML 특수 문자를 바꿔 글이 태그로 읽히지 않게 합니다. &를 가장 먼저 바꿔야 뒤에서 만든 &lt; 등이 다시 바뀌지 않습니다.
export function xmlEscape(value: string): string {
  return stripInvalidXml(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** RFC 822 형식 날짜(예: `Mon, 23 Nov 2026 09:00:00 GMT`) */
export function rfc822(date: Date): string {
  return date.toUTCString();
}

/** RSS 2.0 문서를 만든다. 항목은 호출한 순서(보통 최신순) 그대로 쓴다. */
export function buildRss(channel: RssChannel, items: readonly RssItem[]): string {
  const head = [
    `<title>${xmlEscape(channel.title)}</title>`,
    `<link>${xmlEscape(channel.link)}</link>`,
    `<description>${xmlEscape(channel.description)}</description>`,
    `<language>${xmlEscape(channel.language ?? "ko")}</language>`,
    `<lastBuildDate>${rfc822(channel.lastBuildDate)}</lastBuildDate>`,
    // 피드 자신의 주소(atom:link rel="self"). RSS 검사기가 권장하는 항목입니다.
    `<atom:link href="${xmlEscape(channel.selfUrl)}" rel="self" type="application/rss+xml"/>`,
  ];
  const body = items.map((item) =>
    [
      "    <item>",
      `      <title>${xmlEscape(item.title)}</title>`,
      `      <link>${xmlEscape(item.link)}</link>`,
      `      <guid isPermaLink="false">${xmlEscape(item.guid)}</guid>`,
      `      <pubDate>${rfc822(item.pubDate)}</pubDate>`,
      // 분류가 있을 때만 <category> 줄을 넣습니다(빈 배열을 펼치면 아무것도 안 들어감).
      ...(item.category ? [`      <category>${xmlEscape(item.category)}</category>`] : []),
      `      <description>${xmlEscape(item.description)}</description>`,
      "    </item>",
    ].join("\n"),
  );
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">`,
    "  <channel>",
    ...head.map((line) => `    ${line}`),
    ...body,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

export interface RecentArrival {
  isbn13: string;
  title: string;
  author: string;
  publisher: string;
  pubYear: number;
}

/**
 * 도서관 소식(공지·행사)과 신착 도서를 최신순 RSS 항목으로 만든다.
 * `recent`는 오래된 순서의 마지막 신착 도서들이고, 시드와 같은 규칙(2일 간격)으로 날짜를 정한다.
 */
export function libraryFeedItems(options: {
  siteUrl: string;
  now: Date;
  recent: readonly RecentArrival[];
}): RssItem[] {
  const site = options.siteUrl.replace(/\/$/, "");
  // map<RssItem>: 돌려줄 항목 타입을 적어 두면 칸을 빠뜨렸을 때 바로 알 수 있습니다.
  const notices = demoNotices.map<RssItem>((n, i) => ({
    title: n.title,
    link: `${site}/#news`,
    guid: `r0-notice-${i + 1}`,
    // 소식마다 정해 둔 며칠 전 + 3시간 전(신착과 시각이 겹치지 않게)
    pubDate: new Date(options.now.getTime() - n.daysAgo * DAY - 3 * HOUR),
    description: n.body,
    category: n.kind === "event" ? "행사" : "공지",
  }));
  const arrivals = options.recent.map<RssItem>((b, i) => ({
    title: `새로 들어온 책 · ${b.title}`,
    link: `${site}/books/${b.isbn13}`,
    guid: `r0-arrival-${b.isbn13}`,
    // 신착은 오래된 것부터 2일 간격(시드와 같은 규칙)
    pubDate: new Date(options.now.getTime() - (options.recent.length - i) * 2 * DAY),
    description: `${b.author} · ${b.publisher} · ${b.pubYear}`,
    category: "신착 도서",
  }));
  // 소식과 신착을 섞어 최신순으로
  return [...notices, ...arrivals].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
}

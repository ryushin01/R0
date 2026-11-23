import type { Plugin } from "vite";

/** 공개 사이트 주소. 빌드할 때 `SITE_URL`로 바꿀 수 있다. */
export const SITE_URL = process.env.SITE_URL ?? "https://r0-search-ryushin01.vercel.app";

/** 데모 소식과 최근 신착 도서(스냅숏, CC0)로 RSS 2.0 문서를 만든다. 서버가 필요 없다. */
export async function buildLibraryFeed(siteUrl: string, now: Date): Promise<string> {
  const { buildRss, libraryFeedItems, RECENT_ARRIVAL_COUNT } = await import("@r0/domain");
  const { holdingBooks } = await import("@r0/domain/snapshot");
  const site = siteUrl.replace(/\/$/, "");
  return buildRss(
    {
      title: "R0 도서관 소식·신착 도서",
      link: `${site}/`,
      description: "R0(Read Zero) 도서관의 공지·행사 소식과 새로 들어온 책을 알려 드립니다.",
      selfUrl: `${site}/feed.xml`,
      lastBuildDate: now,
    },
    libraryFeedItems({ siteUrl: site, now, recent: holdingBooks.slice(-RECENT_ARRIVAL_COUNT) }),
  );
}

/** 빌드할 때 소식·신착 도서를 `/feed.xml`로 만들어 결과물에 넣는다. */
export function feedPlugin(siteUrl: string = SITE_URL): Plugin {
  return {
    name: "r0-feed",
    apply: "build",
    async generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "feed.xml",
        source: await buildLibraryFeed(siteUrl, new Date()),
      });
    },
  };
}

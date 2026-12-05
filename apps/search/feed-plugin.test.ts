import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { buildLibraryFeed } from "./feed-plugin.ts";

const here = (file: string) => resolve(process.cwd(), file);
/** Cloudflare Pages _headers에서 한 경로 규칙의 헤더 줄들 */
const headerRule = (path: string) =>
  (
    readFileSync(here("public/_headers"), "utf8")
      .split(/\n(?=\S)/)
      .find((block) => block.startsWith(`${path}\n`)) ?? ""
  )
    .split("\n")
    .slice(1)
    .map((line) => line.trim())
    .filter(Boolean);
const site = "https://example.test";
const now = new Date("2026-11-23T09:00:00Z");

describe("/feed.xml (RSS 2.0)", () => {
  it("XML이 올바르고 필수 요소가 모두 있다", async () => {
    const xml = await buildLibraryFeed(site, now);
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    const rss = doc.documentElement;
    expect(rss.tagName).toBe("rss");
    expect(rss.getAttribute("version")).toBe("2.0");
    const channel = rss.querySelector("channel");
    for (const tag of ["title", "link", "description", "language", "lastBuildDate"]) {
      expect(channel?.querySelector(`:scope > ${tag}`)?.textContent?.trim()).toBeTruthy();
    }
    const items = [...doc.querySelectorAll("item")];
    expect(items.length).toBeGreaterThanOrEqual(10);
    for (const item of items) {
      for (const tag of ["title", "link", "guid", "pubDate", "description"]) {
        expect(item.querySelector(tag)?.textContent?.trim(), tag).toBeTruthy();
      }
      expect(item.querySelector("link")?.textContent).toMatch(/^https:\/\/example\.test\//);
      expect(Number.isFinite(Date.parse(item.querySelector("pubDate")?.textContent ?? ""))).toBe(
        true,
      );
    }
  });

  it("이용자 정보(이름·이메일·카드 번호)가 들어 있지 않다", async () => {
    const xml = await buildLibraryFeed(site, now);
    expect(xml).not.toMatch(/@r0\.example|\b2026\d{4}\b|reader\d/);
  });

  it("페이지가 피드를 자동으로 알리고, 배포 설정이 RSS 형식과 SPA 경로 예외를 지킨다", () => {
    const html = readFileSync(here("index.html"), "utf8");
    expect(html).toMatch(/rel="alternate"\s+type="application\/rss\+xml"[^>]*href="\/feed\.xml"/s);
    expect(headerRule("/feed.xml")).toContain("Content-Type: application/rss+xml; charset=utf-8");
    // SPA 경로는 Pages 기본 동작(루트에 404.html이 없으면 index.html)이라 /feed.xml 같은 실제 파일이 먼저 나간다.
    expect(existsSync(here("public/404.html"))).toBe(false);
    expect(existsSync(here("public/_redirects"))).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import { streamText } from "./stream-text.ts";

async function collect(text: string, options?: Parameters<typeof streamText>[1]) {
  const out: string[] = [];
  for await (const part of streamText(text, { wait: () => Promise.resolve(), ...options })) {
    out.push(part);
  }
  return out;
}

describe("streamText", () => {
  it("앞에서부터 길어지다가 마지막에 전체 글을 돌려준다", async () => {
    const parts = await collect("확인했습니다. 감사합니다!");
    expect(parts.at(-1)).toBe("확인했습니다. 감사합니다!");
    for (let i = 1; i < parts.length; i += 1) {
      const prev = parts[i - 1] ?? "";
      const cur = parts[i] ?? "";
      expect(cur.startsWith(prev)).toBe(true);
      expect(cur.length).toBeGreaterThan(prev.length);
    }
  });

  it("긴 글도 조각 수를 제한해 전체 시간이 길어지지 않는다", async () => {
    const parts = await collect("가".repeat(900), { maxChunks: 30 });
    expect(parts.length).toBeLessThanOrEqual(30);
    expect(parts.at(-1)).toBe("가".repeat(900));
  });

  it("이모지·조합 문자를 중간에서 자르지 않는다", async () => {
    const text = "👩‍👩‍👧 안녕 🇰🇷";
    const parts = await collect(text, { maxChunks: 100 });
    for (const part of parts) expect(text.startsWith(part)).toBe(true);
    expect(parts.map((p) => p.length)).not.toContain(1);
  });

  it("빈 글은 아무것도 돌려주지 않고, 중단 신호가 오면 멈춘다", async () => {
    expect(await collect("")).toEqual([]);
    const controller = new AbortController();
    const out: string[] = [];
    for await (const part of streamText("가나다라마바사아자차", {
      signal: controller.signal,
      wait: () => Promise.resolve(),
      maxChunks: 10,
    })) {
      out.push(part);
      controller.abort();
    }
    expect(out).toHaveLength(1);
  });

  it("각 조각 사이에 지정한 시간만큼 기다린다", async () => {
    const waits: number[] = [];
    await collect("가나다라", {
      delayMs: 40,
      maxChunks: 4,
      wait: (ms) => (waits.push(ms), Promise.resolve()),
    });
    expect(waits.length).toBeGreaterThan(0);
    expect(new Set(waits)).toEqual(new Set([40]));
  });
});

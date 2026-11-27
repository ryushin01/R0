import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { connectRealtime } from "./realtime.ts";

/** 브라우저 WebSocket 대역: 열기·메시지·닫기를 테스트에서 일으킨다. */
class FakeSocket extends EventTarget {
  static readonly OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = 0;
  sent: string[] = [];
  constructor(readonly url: string) {
    super();
    FakeSocket.all.push(this);
  }
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.readyState = 3;
  }
  open() {
    this.readyState = FakeSocket.OPEN;
    this.dispatchEvent(new Event("open"));
  }
  message(data: string) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
  drop(code: number) {
    this.readyState = 3;
    this.dispatchEvent(Object.assign(new Event("close"), { code }));
  }
}

const latest = () => FakeSocket.all[FakeSocket.all.length - 1];

beforeEach(() => {
  FakeSocket.all = [];
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", FakeSocket);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("실시간 연결", () => {
  it("토큰을 주소에 싣고, 검증한 이벤트만 넘기며 열렸을 때만 보낸다", () => {
    const events: unknown[] = [];
    const status: boolean[] = [];
    const conn = connectRealtime(
      "ws://x/ws",
      "t k",
      (e) => events.push(e),
      (s) => status.push(s),
    );
    expect(latest()?.url).toBe("ws://x/ws?token=t%20k");
    expect(conn.send({ type: "ping" })).toBe(false);
    latest()?.open();
    expect(status).toEqual([true]);
    expect(conn.send({ type: "ping" })).toBe(true);
    expect(latest()?.sent).toEqual(['{"type":"ping"}']);
    latest()?.message('{"type":"pong"}');
    latest()?.message('{"type":"unknown"}');
    latest()?.message("{broken");
    expect(events).toEqual([{ type: "pong" }]);
  });

  it("끊기면 점점 늘어나는 간격으로 다시 붙고, 인증 실패(4401)나 닫기 뒤에는 붙지 않는다", () => {
    const status: boolean[] = [];
    const conn = connectRealtime(
      "ws://x/ws",
      "t",
      () => undefined,
      (s) => status.push(s),
    );
    latest()?.open();
    latest()?.drop(1006);
    expect(status).toEqual([true, false]);
    vi.advanceTimersByTime(999);
    expect(FakeSocket.all).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(FakeSocket.all).toHaveLength(2);
    latest()?.drop(4401);
    vi.advanceTimersByTime(60_000);
    expect(FakeSocket.all).toHaveLength(2);
    conn.close();
    expect(latest()?.readyState).toBe(3);
  });
});

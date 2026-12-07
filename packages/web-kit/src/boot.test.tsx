import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, createApi, errorMessage } from "./api.ts";
import { bootBackend } from "./backend.ts";
import { createBoot } from "./boot.ts";
import { collectedVitals, initMonitoring } from "./monitoring.ts";
import { BackendProvider, BackendStatus, useBackend } from "./react.tsx";
import { createSessionStore } from "./session.ts";

const startDemo = vi.fn<(options: unknown) => Promise<{ reset: () => Promise<void> }>>(() =>
  Promise.resolve({ reset: () => Promise.resolve() }),
);
vi.mock("@r0/demo", () => ({ startDemo: (options: unknown) => startDemo(options) }));

// 공통 화면 요소는 스타일(vanilla-extract) 없이 같은 역할의 네이티브 요소로 대신한다.
vi.mock("@r0/ui", () => ({
  StatusBanner: ({ action, children }: { action: ReactNode; children: ReactNode }) => (
    <div role="status">
      {children}
      {action}
    </div>
  ),
  HudButton: ({
    children,
    disabled,
    onClick,
  }: {
    children: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
}));

const vitalsHandlers: ((m: { name: string; value: number }) => void)[] = [];
vi.mock("web-vitals", () => {
  const on = (h: (m: { name: string; value: number }) => void) => vitalsHandlers.push(h);
  return { onCLS: on, onINP: on, onLCP: on, onFCP: on, onTTFB: on };
});
const sentryInit = vi.fn();
const setMeasurement = vi.fn();
vi.mock("@sentry/react", () => ({
  init: (o: unknown) => sentryInit(o),
  setMeasurement: (...a: unknown[]) => setMeasurement(...a),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("서버 연결 정하기(데모·대체)", () => {
  it("데모 플래그면 서버를 확인하지 않고 브라우저 안 데모 백엔드를 띄운다", async () => {
    const fetcher = vi.fn(() => Promise.resolve(new Response("ok")));
    const info = await bootBackend({
      demoDbName: "r0-test",
      demoFlag: true,
      apiUrl: "http://127.0.0.1:4000",
      baseUrl: "/app/",
      fetcher,
    });
    expect(fetcher).not.toHaveBeenCalled();
    expect(info.mode).toBe("demo");
    expect(info.apiBase).toBe(`${window.location.origin}/app/api`);
    expect(info.wsUrl).toBe(`${window.location.origin.replace(/^http/, "ws")}/app/ws`);
    expect(startDemo).toHaveBeenCalledWith(
      expect.objectContaining({ dbName: "r0-test", workerUrl: "/app/mockServiceWorker.js" }),
    );
  });

  it("서버 주소가 있지만 닿지 않으면 대체(fallback)로 표시한다", async () => {
    const info = await bootBackend({
      demoDbName: "r0-test",
      demoFlag: false,
      apiUrl: "http://127.0.0.1:9",
      baseUrl: "/",
      fetcher: () => Promise.reject(new TypeError("Failed to fetch")),
    });
    expect(info.mode).toBe("fallback");
  });
});

describe("안내 띠", () => {
  const sessions = createSessionStore("s", window.localStorage);
  const api = createApi("/api", sessions);

  it("서버 모드면 띠를 보이지 않는다", () => {
    render(
      <BackendProvider value={{ info: { mode: "server", apiBase: "", wsUrl: "" }, api, sessions }}>
        <BackendStatus />
      </BackendProvider>,
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("대체 모드면 오프라인 안내를, 확인하면 데이터를 초기화한다", async () => {
    const reset = vi.fn(() => Promise.resolve());
    const reload = vi.fn();
    vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...window.location, reload },
    });
    render(
      <BackendProvider
        value={{ info: { mode: "fallback", apiBase: "", wsUrl: "", reset }, api, sessions }}
      >
        <BackendStatus />
      </BackendProvider>,
    );
    expect(screen.getByRole("status").textContent).toContain("오프라인 데이터로 표시 중");
    const button = screen.getByRole("button", { name: "데이터 초기화" });
    fireEvent.click(button);
    expect(reset).not.toHaveBeenCalled();
    fireEvent.click(button);
    await vi.waitFor(() => expect(reload).toHaveBeenCalled());
    expect(reset).toHaveBeenCalled();
  });

  it("Provider 밖에서 쓰면 알려 준다", () => {
    function Probe() {
      useBackend();
      return null;
    }
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow("BackendProvider 안에서만");
  });
});

describe("모니터링", () => {
  it("DSN이 없으면 Sentry 없이 Web Vitals만 모으고, 있으면 Sentry에도 보낸다", async () => {
    await initMonitoring({ dsn: undefined, app: "search" });
    expect(sentryInit).not.toHaveBeenCalled();
    vitalsHandlers.forEach((h) => h({ name: "LCP", value: 1200 }));
    expect(collectedVitals().length).toBe(5);

    vitalsHandlers.length = 0;
    await initMonitoring({ dsn: "https://k@o.test/1", app: "admin", release: "1" });
    expect(sentryInit).toHaveBeenCalledWith(
      expect.objectContaining({ dsn: "https://k@o.test/1", tracesSampleRate: 0 }),
    );
    vitalsHandlers[0]?.({ name: "CLS", value: 0.01 });
    vitalsHandlers[1]?.({ name: "LCP", value: 900 });
    expect(setMeasurement).toHaveBeenCalledWith("CLS", 0.01, "");
    expect(setMeasurement).toHaveBeenCalledWith("LCP", 900, "millisecond");
  });
});

describe("앱 준비(createBoot)", () => {
  const options = {
    app: "search" as const,
    sentryDsn: undefined,
    demo: true,
    apiUrl: undefined,
    baseUrl: "/",
    failText: "준비하지 못했습니다.",
  };

  it("여러 번 불러도 한 번만 준비하고 같은 결과를 돌려준다", async () => {
    startDemo.mockClear();
    const boot = createBoot(options);
    expect(boot()).toBe(boot());
    const result = await boot();
    expect(result.error).toBeNull();
    expect(result.backend?.info.mode).toBe("demo");
    expect(startDemo).toHaveBeenCalledTimes(1);
  });

  it("준비에 실패하면 예외 대신 안내 문구를 돌려준다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    startDemo.mockRejectedValueOnce(new Error("IndexedDB 막힘"));
    const result = await createBoot(options)();
    expect(result).toEqual({ backend: null, error: "준비하지 못했습니다." });
  });
});

describe("오류 문구", () => {
  it("서버가 보낸 메시지가 있으면 그것을, 아니면 대신할 문구를 쓴다", () => {
    expect(errorMessage(new ApiError(409, "conflict", "이미 예약했습니다."), "실패")).toBe(
      "이미 예약했습니다.",
    );
    expect(errorMessage(new TypeError("x"), "실패")).toBe("실패");
  });
});

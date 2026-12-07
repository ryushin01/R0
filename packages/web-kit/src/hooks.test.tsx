import { render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createApi } from "./api.ts";
import { useDocumentTitle } from "./document-title.ts";
import {
  BackendProvider,
  useApi,
  useBackendInfo,
  useCurrentUser,
  useSessions,
  useToken,
} from "./react.tsx";
import { createSessionStore } from "./session.ts";

// 화면 요소(vanilla-extract)는 이 테스트에서 쓰지 않으므로 빈 컴포넌트로 바꾼다.
vi.mock("@r0/ui", () => ({ StatusBanner: () => null, HudButton: () => null }));

const session = {
  token: "t1",
  expiresAt: "2999-01-01T00:00:00Z",
  user: { id: "p1", role: "patron" as const, name: "이하늘", cardNo: "20260001" },
};

function Who() {
  const user = useCurrentUser();
  const token = useToken();
  return <p>{user ? `${user.name}·${token}` : "로그인 안 함"}</p>;
}

describe("백엔드 훅", () => {
  it("연결 정보·API·세션 저장소를 꺼내고, 로그인하면 다시 그린다", () => {
    const sessions = createSessionStore(`hooks-${Math.random()}`, window.sessionStorage);
    const backend = {
      info: { mode: "demo" as const, apiBase: "/api", wsUrl: "ws://x/ws" },
      api: createApi("/api", sessions),
      sessions,
    };
    const { result } = renderHook(
      () => ({ info: useBackendInfo(), api: useApi(), s: useSessions() }),
      {
        wrapper: ({ children }) => <BackendProvider value={backend}>{children}</BackendProvider>,
      },
    );
    expect(result.current.info.mode).toBe("demo");
    expect(result.current.api).toBe(backend.api);
    expect(result.current.s).toBe(sessions);

    const { rerender } = render(
      <BackendProvider value={backend}>
        <Who />
      </BackendProvider>,
    );
    expect(screen.getByText("로그인 안 함").textContent).toBeTruthy();
    sessions.set(session);
    rerender(
      <BackendProvider value={backend}>
        <Who />
      </BackendProvider>,
    );
    expect(screen.getByText("이하늘·t1").textContent).toBeTruthy();
  });
});

describe("페이지 제목", () => {
  it("제목 · 사이트 이름, 제목이 비면 사이트 이름만", () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title, "R0 도서관 검색"), {
      initialProps: { title: "내 서재" },
    });
    expect(document.title).toBe("내 서재 · R0 도서관 검색");
    rerender({ title: "" });
    expect(document.title).toBe("R0 도서관 검색");
  });
});

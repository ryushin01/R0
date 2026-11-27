import { BackendProvider, createApi, createSessionStore } from "@r0/web-kit";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminLayout } from "./AdminLayout.tsx";

/** antd Sider가 중단점(lg)을 matchMedia로 재므로, 좁은 화면인지 정해 둔다. */
function stubScreen(narrow: boolean) {
  // antd Menu가 넘침 계산에 쓰는 ResizeObserver(jsdom에 없음)
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", (media: string): MediaQueryList => ({
    matches: narrow && media.includes("max-width"),
    media,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }));
}

function renderLayout() {
  const sessions = createSessionStore(`layout-${Math.random()}`, window.sessionStorage);
  const api = createApi("http://localhost/api", sessions, async () => new Response("{}"));
  return render(
    <BackendProvider
      value={{
        info: { mode: "server", apiBase: "http://localhost/api", wsUrl: "ws://localhost/ws" },
        api,
        sessions,
      }}
    >
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route
            path="*"
            element={
              <AdminLayout>
                <h1>본문</h1>
              </AdminLayout>
            }
          />
        </Routes>
      </MemoryRouter>
    </BackendProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("사서 콘솔 틀", () => {
  it("넓은 화면에서는 메뉴 단추 없이 메뉴와 폭 조절 손잡이를 보여 준다", () => {
    stubScreen(false);
    renderLayout();
    expect(screen.queryByRole("button", { name: "메뉴" })).not.toBeInTheDocument();
    expect(screen.getByRole("separator", { name: "사서 메뉴 폭 조절" })).toBeInTheDocument();
  });

  it("좁은 화면에서는 메뉴 단추로 서랍을 열고, Escape·메뉴 고르기로 닫으며 초점을 돌려준다", async () => {
    stubScreen(true);
    const user = userEvent.setup();
    renderLayout();
    const toggle = await screen.findByRole("button", { name: "메뉴" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", "admin-sider");
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "메뉴 닫기" })).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "메뉴 닫기" })).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();

    await user.click(toggle);
    await user.click(screen.getByRole("menuitem", { name: "장서" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);
    await user.click(screen.getByRole("button", { name: "메뉴 닫기" }));
    await act(async () => undefined);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});

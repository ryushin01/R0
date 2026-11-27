import { BackendProvider, createApi, createSessionStore } from "@r0/web-kit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";

/** 가짜 서버(경로 → 응답)로 화면을 그린다. */
export function renderWithBackend(
  ui: ReactNode,
  routes: Record<string, (body: unknown) => [number, unknown]> = {},
  path = "/",
) {
  const sessions = createSessionStore(`test-${Math.random()}`, window.sessionStorage);
  const calls: { path: string; body: unknown }[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    // API 클라이언트(ky)는 Request를 넘긴다. 문자열 주소로 불러도 같게 읽는다.
    const request = input instanceof Request ? input : new Request(input, init);
    const url = new URL(request.url);
    const key = `${request.method} ${url.pathname}`;
    const text = await request.text();
    const body: unknown = text ? JSON.parse(text) : null;
    calls.push({ path: key, body });
    const handler = routes[key];
    const [status, data] = handler
      ? handler(body)
      : [404, { error: { code: "not_found", message: "없는 주소" } }];
    return new Response(JSON.stringify(data), {
      status,
      headers: { "content-type": "application/json" },
    });
  };
  const api = createApi("http://localhost/api", sessions, fetcher);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const result = render(
    <QueryClientProvider client={client}>
      <BackendProvider
        value={{
          info: { mode: "demo", apiBase: "http://localhost/api", wsUrl: "ws://localhost/ws" },
          api,
          sessions,
        }}
      >
        <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
      </BackendProvider>
    </QueryClientProvider>,
  );
  return { ...result, calls, sessions };
}

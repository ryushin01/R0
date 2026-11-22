import { type Backend, BackendProvider } from "@r0/web-kit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration } from "react-router";

import { BookPage } from "@/pages/book";
import { HomePage } from "@/pages/home";
import { LoginPage } from "@/pages/login";
import { MyPage } from "@/pages/my";
import { NotFoundPage } from "@/pages/not-found";
import { SearchPage } from "@/pages/search";
import { SiteFrame } from "@/widgets/site-frame";

import { boot } from "../model/boot.ts";
import { Opening } from "./Opening.tsx";

function Layout() {
  return (
    <SiteFrame>
      <ScrollRestoration />
      <Outlet />
    </SiteFrame>
  );
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/search", element: <SearchPage /> },
      { path: "/books/:id", element: <BookPage /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/my", element: <MyPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
});

export function App() {
  const [backend, setBackend] = useState<Backend | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    boot().then(setBackend, (e: unknown) => {
      console.error(e);
      setError("도서관 데이터를 준비하지 못했습니다. 새로 고침해 주세요.");
    });
  }, []);
  if (!backend) return <Opening error={error} />;
  return (
    <QueryClientProvider client={queryClient}>
      <BackendProvider value={backend}>
        <RouterProvider router={router} />
      </BackendProvider>
    </QueryClientProvider>
  );
}

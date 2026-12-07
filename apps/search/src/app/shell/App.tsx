import { Opening } from "@r0/ui";
import { BackendProvider } from "@r0/web-kit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, use } from "react";
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration } from "react-router";

import { BookPage } from "@/pages/book";
import { HomePage } from "@/pages/home";
import { LoginPage } from "@/pages/login";
import { MyPage } from "@/pages/my";
import { NotFoundPage } from "@/pages/not-found";
import { SearchPage } from "@/pages/search";
import { SiteFrame } from "@/widgets/site-frame";

import { boot } from "../model/boot.ts";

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

const STATUS = "서가를 불러오는 중";

export function App() {
  return (
    <Suspense fallback={<Opening status={STATUS} />}>
      <Booted />
    </Suspense>
  );
}

function Booted() {
  const { backend, error } = use(boot());
  if (!backend) return <Opening status={STATUS} error={error} />;
  return (
    <QueryClientProvider client={queryClient}>
      <BackendProvider value={backend}>
        <RouterProvider router={router} />
      </BackendProvider>
    </QueryClientProvider>
  );
}

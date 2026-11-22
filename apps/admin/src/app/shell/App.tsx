import { type Backend, BackendProvider } from "@r0/web-kit";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { App as AntApp, ConfigProvider } from "antd";
import koKR from "antd/locale/ko_KR";
import { useEffect, useState } from "react";
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  ScrollRestoration,
  useLocation,
} from "react-router";

import { keys, RealtimeProvider, useApi, useCurrentUser, useToken } from "@/shared/api";
import { AdminLayout } from "@/widgets/admin-layout";

import { boot } from "../model/boot.ts";
import { Opening } from "./Opening.tsx";
import { antdTheme } from "./theme.ts";

/** 사서만 들어오게 막고, 실시간 연결과 메뉴의 읽지 않은 대화 수를 준비한다. */
function Protected() {
  const user = useCurrentUser();
  const token = useToken();
  const location = useLocation();
  if (!user || user.role !== "librarian")
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return (
    <RealtimeProvider token={token}>
      <ProtectedLayout />
    </RealtimeProvider>
  );
}

function ProtectedLayout() {
  const api = useApi();
  const threads = useQuery({
    queryKey: keys.threads,
    queryFn: () => api.threads(),
    refetchInterval: 60_000,
  });
  const unread = threads.data?.reduce((n, t) => n + t.unread, 0) ?? 0;
  return (
    <AdminLayout unread={unread}>
      <ScrollRestoration />
      <Outlet />
    </AdminLayout>
  );
}

const router = createBrowserRouter([
  { path: "/login", lazy: async () => ({ Component: (await import("@/pages/login")).LoginPage }) },
  {
    element: <Protected />,
    children: [
      {
        path: "/",
        lazy: async () => ({ Component: (await import("@/pages/dashboard")).DashboardPage }),
      },
      {
        path: "/circulation",
        lazy: async () => ({ Component: (await import("@/pages/circulation")).CirculationPage }),
      },
      {
        path: "/loans",
        lazy: async () => ({ Component: (await import("@/pages/loans")).LoansPage }),
      },
      {
        path: "/reservations",
        lazy: async () => ({ Component: (await import("@/pages/reservations")).ReservationsPage }),
      },
      {
        path: "/books",
        lazy: async () => ({ Component: (await import("@/pages/books")).BooksPage }),
      },
      {
        path: "/books/:id",
        lazy: async () => ({ Component: (await import("@/pages/book")).BookPage }),
      },
      {
        path: "/acquisitions",
        lazy: async () => ({ Component: (await import("@/pages/acquisitions")).AcquisitionsPage }),
      },
      {
        path: "/patrons",
        lazy: async () => ({ Component: (await import("@/pages/patrons")).PatronsPage }),
      },
      {
        path: "/messages",
        lazy: async () => ({ Component: (await import("@/pages/messages")).MessagesPage }),
      },
      {
        path: "/notices",
        lazy: async () => ({ Component: (await import("@/pages/notices")).NoticesPage }),
      },
      {
        path: "*",
        lazy: async () => ({ Component: (await import("@/pages/not-found")).NotFoundPage }),
      },
    ],
  },
]);

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: false } },
});

export function App() {
  const [backend, setBackend] = useState<Backend | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    boot().then(setBackend, (e: unknown) => {
      console.error(e);
      setError("사서 콘솔을 준비하지 못했습니다. 새로 고침해 주세요.");
    });
  }, []);
  if (!backend) return <Opening error={error} />;
  return (
    <ConfigProvider theme={antdTheme} locale={koKR}>
      <AntApp>
        <QueryClientProvider client={queryClient}>
          <BackendProvider value={backend}>
            <RouterProvider router={router} />
          </BackendProvider>
        </QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  );
}

// [파일 설명] 사서 콘솔의 뼈대: 준비가 끝날 때까지 오프닝 화면, 끝나면 테마·데이터 캐시·백엔드·주소(라우터)를 차례로 감싸고, 사서만 들어오게 막습니다.
import { Opening } from "@r0/ui";
import { BackendProvider } from "@r0/web-kit";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
// antd의 App은 우리 App과 이름이 겹쳐 AntApp으로 바꿔 부릅니다(message·modal 같은 전역 안내에 테마를 입힘).
import { App as AntApp, ConfigProvider } from "antd";
// antd 문구(날짜 고르기·표 등)를 한국어로
import koKR from "antd/locale/ko_KR";
// use(): React 19에서 Promise를 컴포넌트 안에서 바로 읽는 함수. 끝나기 전에는 가장 가까운 Suspense의 대체 화면을 보여 줍니다.
import { Suspense, use } from "react";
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
import { antdTheme } from "./theme.ts";

// 사서만 들어오게 막고, 실시간 연결과 메뉴의 읽지 않은 대화 수를 준비합니다.
function Protected() {
  const user = useCurrentUser();
  const token = useToken();
  const location = useLocation();
  // 로그인하지 않았거나 사서가 아니면 로그인 화면으로 보냅니다.
  if (!user || user.role !== "librarian")
    // replace: 방문 기록을 바꿔 뒤로 가기로 막힌 화면에 돌아오지 않게 합니다. state.from에 지금 주소(검색 조건 포함)를 남겨 로그인한 뒤 돌아옵니다.
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return (
    // 보호된 화면 전체가 하나의 WebSocket 연결을 나눠 씁니다.
    <RealtimeProvider token={token}>
      <ProtectedLayout />
    </RealtimeProvider>
  );
}

// 사서 화면의 틀(메뉴 + 본문). 메뉴에 보일 읽지 않은 대화 수를 받습니다.
function ProtectedLayout() {
  const api = useApi();
  const threads = useQuery({
    queryKey: keys.threads,
    queryFn: () => api.threads(),
    // 1분마다 다시 받습니다(실시간 연결이 끊겨도 숫자가 너무 오래 멈추지 않게).
    refetchInterval: 60_000,
  });
  // 대화마다 읽지 않은 수를 더합니다(reduce: 배열을 값 하나로 접기).
  const unread = threads.data?.reduce((n, t) => n + t.unread, 0) ?? 0;
  return (
    <AdminLayout unread={unread}>
      {/* 화면을 옮길 때 스크롤을 맨 위로, 뒤로 가기면 예전 위치로 되돌립니다. */}
      <ScrollRestoration />
      {/* Outlet: 지금 주소에 맞는 자식 화면이 그려지는 자리 */}
      <Outlet />
    </AdminLayout>
  );
}

// 주소 ↔ 화면 표. lazy: 그 화면에 처음 들어갈 때 코드를 내려받아(코드 분할) 첫 화면 JS를 작게 유지합니다.
const router = createBrowserRouter([
  { path: "/login", lazy: async () => ({ Component: (await import("@/pages/login")).LoginPage }) },
  {
    // 아래 화면들은 모두 Protected 안에서 그려져 로그인 확인을 거칩니다(element 없이 children만 공유하는 레이아웃 경로).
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

// 서버 데이터 캐시. 15초 동안은 새로 받지 않고(staleTime), 실패하면 한 번만 다시 시도하며, 창으로 돌아올 때마다 새로 받지는 않습니다.
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: false } },
});

const STATUS = "사서 콘솔을 준비하는 중";

// 준비(boot)가 끝날 때까지 Suspense가 오프닝 화면을 보여 줍니다.
export function App() {
  return (
    <Suspense fallback={<Opening status={STATUS} />}>
      <Booted />
    </Suspense>
  );
}

// 준비가 끝난 뒤의 앱. use()로 준비 결과를 읽습니다(같은 Promise라 여러 번 그려도 다시 준비하지 않음).
function Booted() {
  const { backend, error } = use(boot());
  // 준비에 실패했으면 오프닝 화면에 오류를 보입니다.
  if (!backend) return <Opening status={STATUS} error={error} />;
  return (
    // 바깥부터: antd 테마·한국어 → antd 전역 안내 → 데이터 캐시 → 백엔드(API·세션) → 주소에 맞는 화면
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

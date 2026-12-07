// [파일 설명] 검색 웹의 뼈대: 준비가 끝날 때까지 오프닝 화면, 끝나면 데이터 캐시·백엔드·주소(라우터)를 차례로 감싸 화면을 그립니다.
// 오프닝 화면은 두 앱이 같이 쓰므로 공통 화면 요소 패키지(@r0/ui)에 있습니다.
import { Opening } from "@r0/ui";
// BackendProvider: 아래 모든 화면이 API·세션·연결 정보를 꺼내 쓸 수 있게 Context로 내려 줍니다.
import { BackendProvider } from "@r0/web-kit";
// TanStack Query: 서버 데이터를 가져오고 캐시(잠시 기억)해, 같은 데이터를 여러 화면이 다시 받지 않게 합니다.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
// use: React 19의 새 API. Promise를 넘기면 끝날 때까지 가장 가까운 <Suspense>의 fallback을 보여 주고, 끝나면 그 값을 돌려줍니다.
import { Suspense, use } from "react";
// react-router v8. createBrowserRouter는 주소창(URL)과 화면을 잇는 "데이터 라우터"를 만듭니다.
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration } from "react-router";

// 각 페이지는 pages 계층의 슬라이스 공개 창구(index.ts)에서 가져옵니다.
import { BookPage } from "@/pages/book";
import { HomePage } from "@/pages/home";
import { LoginPage } from "@/pages/login";
import { MyPage } from "@/pages/my";
import { NotFoundPage } from "@/pages/not-found";
import { SearchPage } from "@/pages/search";
// widgets 계층: 여러 페이지가 함께 쓰는 큰 화면 덩어리(머리글·바닥글 틀)입니다.
import { SiteFrame } from "@/widgets/site-frame";

// 같은 계층(app) 안에서는 상대 경로로 가져옵니다.
import { boot } from "../model/boot.ts";

// 모든 페이지가 공유하는 틀. 주소가 바뀌어도 이 틀은 그대로 두고 가운데(Outlet)만 바뀝니다.
function Layout() {
  return (
    <SiteFrame>
      {/* 화면을 옮길 때 스크롤을 맨 위로, 뒤로 가기면 예전 위치로 되돌려 줍니다. */}
      <ScrollRestoration />
      {/* Outlet: 지금 주소에 맞는 자식 경로의 화면이 이 자리에 들어옵니다. */}
      <Outlet />
    </SiteFrame>
  );
}

// 경로 표는 컴포넌트 밖(모듈 최상단)에서 한 번만 만듭니다. 안에서 만들면 다시 그릴 때마다 라우터가 새로 생깁니다.
const router = createBrowserRouter([
  {
    // path가 없는 부모 경로: 주소를 차지하지 않고 틀(Layout)만 씌웁니다.
    element: <Layout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/search", element: <SearchPage /> },
      // ":id"는 주소의 그 자리 글자를 매개변수로 받습니다(useParams로 읽음).
      { path: "/books/:id", element: <BookPage /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/my", element: <MyPage /> },
      // "*"는 위 어느 것과도 맞지 않는 주소(없는 화면)입니다.
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

const queryClient = new QueryClient({
  // 30초 동안은 새로 받지 않고(staleTime), 실패하면 한 번만 다시 시도하며, 창으로 돌아올 때 자동으로 다시 받지 않습니다.
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
});

// 준비 중 안내 문구(오프닝 화면이 role="status"로 화면 낭독기에 읽어 줍니다).
const STATUS = "서가를 불러오는 중";

// Suspense: 안쪽(Booted)이 use()로 기다리는 동안 fallback(오프닝 화면)을 대신 보여 줍니다. effect와 상태 없이 "로딩 중"을 표현하는 React 19 방식입니다.
export function App() {
  return (
    <Suspense fallback={<Opening status={STATUS} />}>
      <Booted />
    </Suspense>
  );
}

// 준비 결과를 읽어 화면을 고르는 컴포넌트. use()는 Suspense 경계 "안쪽"에서 불러야 하므로 따로 뺐습니다.
function Booted() {
  // boot()는 늘 같은 Promise를 주므로 다시 그려도 기다림이 반복되지 않습니다. 실패해도 예외 대신 { error }를 주어 따로 오류 경계가 필요 없습니다.
  const { backend, error } = use(boot());
  // 준비에 실패했으면 오프닝 화면에 안내를 띄웁니다(role="alert"로 바로 읽힘).
  if (!backend) return <Opening status={STATUS} error={error} />;
  return (
    // 바깥에서 안쪽으로: 데이터 캐시 → 백엔드 → 라우터. 안쪽 컴포넌트는 바깥 Provider들을 모두 쓸 수 있습니다.
    <QueryClientProvider client={queryClient}>
      <BackendProvider value={backend}>
        <RouterProvider router={router} />
      </BackendProvider>
    </QueryClientProvider>
  );
}

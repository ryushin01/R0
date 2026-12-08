// [파일 설명] 사서 콘솔 틀: 왼쪽 메뉴(경계 손잡이로 폭 조절), 머리글(사서 이름·로그아웃), 본문
// 공통 화면 요소: CRT 번짐 필터, 로고, 폭 조절 손잡이, 본문 바로가기, 별 배경
import {
  CrtFilters,
  Logo,
  LOGO_CREDIT,
  ResizeHandle,
  SkipLink,
  Starfield,
  visuallyHidden,
} from "@r0/ui";
import { Badge, Button, Layout, Menu } from "antd";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";

import { BackendStatus, useCurrentUser, useSessions } from "@/shared/api";
import { config } from "@/shared/config";

import { SIDEBAR_WIDTH, useSidebarWidth } from "../model/sidebar-width.ts";
import * as s from "./layout.css.ts";

// 메뉴 영역의 id. "메뉴" 단추의 aria-controls와 손잡이가 이 id로 무엇을 조절하는지 알립니다.
const SIDER_ID = "admin-sider";

// 메뉴 항목: key는 옮겨 갈 경로, label은 보일 이름
const MENU = [
  { key: "/", label: "대시보드" },
  { key: "/circulation", label: "대출·반납 데스크" },
  { key: "/loans", label: "대출 현황" },
  { key: "/reservations", label: "예약" },
  { key: "/books", label: "장서" },
  { key: "/acquisitions", label: "도서 들이기" },
  { key: "/patrons", label: "이용자" },
  { key: "/messages", label: "대화" },
  { key: "/notices", label: "소식" },
];

// 사서 콘솔 틀: 왼쪽 메뉴(경계 손잡이로 폭 조절), 머리글(사서 이름·로그아웃), 본문.
// 좁은 화면(lg 아래)에서는 메뉴를 접고 머리글의 "메뉴" 단추로 서랍처럼 띄웁니다. antd 기본 접힘 단추는
// 본문 머리글을 덮고 키보드로 닿지 않아 쓰지 않습니다.
// unread = 0: 넘기지 않으면 0(구조 분해 기본값)
export function AdminLayout({ children, unread = 0 }: { children: ReactNode; unread?: number }) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const sessions = useSessions();
  // 사이드바 폭(브라우저에 저장된 값)과 바꾸기 함수
  const [width, setWidth] = useSidebarWidth();
  // 메뉴가 접혔는지(antd Sider가 화면 폭에 따라 알려 주기도 함)
  const [collapsed, setCollapsed] = useState(false);
  // 좁은 화면 여부(antd 중단점 lg). 이때 메뉴는 본문 위에 겹치는 서랍이 됩니다.
  const [narrow, setNarrow] = useState(false);
  const drawerOpen = narrow && !collapsed;
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // 직전에 서랍이 열려 있었는지. 처음 그릴 때 "메뉴" 단추로 초점을 뺏지 않으려고 기억합니다.
  const wasOpen = useRef(false);

  // 서랍을 열면 닫기 단추로, 닫으면 "메뉴" 단추로 초점을 옮깁니다(접근성: 모달처럼 초점 이동과 복귀). Escape로 닫습니다.
  useEffect(() => {
    if (drawerOpen) closeRef.current?.focus();
    else if (wasOpen.current) toggleRef.current?.focus();
    wasOpen.current = drawerOpen;
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCollapsed(true);
    };
    // 문서 전체에서 Escape를 듣고, 정리 함수에서 반드시 떼어 냅니다(떼지 않으면 감시가 쌓임).
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);
  // 지금 경로에 해당하는 메뉴를 선택 상태로. 대시보드("/")는 정확히 같을 때만, 나머지는 하위 경로(/books/123)까지 포함합니다.
  const selected = MENU.filter((m) =>
    m.key === "/" ? location.pathname === "/" : location.pathname.startsWith(m.key),
  ).map((m) => m.key);

  return (
    <>
      {/* 키보드 사용자가 메뉴를 건너뛰고 본문(#main)으로 바로 가는 링크(Tab을 처음 누르면 보임) */}
      <SkipLink />
      {/* 제목의 CRT 번짐에 쓰는 SVG 필터 정의(한 번만 넣어 두면 CSS에서 가져다 씀) */}
      <CrtFilters />
      {/* 별 배경(어드민은 행성 지평선 없이, 별은 적게) */}
      <Starfield horizon={false} density={120} />
      <div className={s.shell}>
        {/* 서랍이 열린 동안 가려진 안내 띠에 초점이 가지 않게 합니다. inert는 그 안을 클릭·Tab·스크린리더에서 모두 빼는 HTML 속성입니다(감싸개는 display: contents라 레이아웃에 끼지 않음). */}
        <div className={s.passthrough} inert={drawerOpen}>
          {/* 서버 연결 상태 안내 띠(데모·오프라인일 때) */}
          <BackendStatus />
        </div>
        <Layout className={s.layout}>
          <Layout.Sider
            id={SIDER_ID}
            // 화면이 lg(992px)보다 좁아지면 antd가 onBreakpoint로 알려 주고 메뉴를 접습니다.
            breakpoint="lg"
            collapsible
            collapsed={collapsed}
            // 접히면 폭 0(아이콘만 남기는 방식이 아니라 완전히 숨김)
            collapsedWidth={0}
            // antd 기본 접힘 단추는 쓰지 않습니다(위 설명).
            trigger={null}
            width={width}
            onCollapse={setCollapsed}
            onBreakpoint={setNarrow}
            className={drawerOpen ? `${s.sider} ${s.drawer}` : s.sider}
            theme="dark"
            // 폭 0으로 접힌 메뉴 안 링크가 보이지 않는데 Tab으로 닿지 않게 합니다.
            inert={collapsed}
          >
            {/* 서랍일 때만 보이는 닫기 단추(열면 여기로 초점이 옴) */}
            {drawerOpen ? (
              <Button ref={closeRef} className={s.drawerClose} onClick={() => setCollapsed(true)}>
                메뉴 닫기
              </Button>
            ) : null}
            <Link to="/" className={s.brand}>
              <Logo size={44} />
              <span className={s.brandText}>
                {/* 로고만으로는 이름을 알 수 없어 스크린리더에만 "R0"를 읽힙니다. */}
                <span className={visuallyHidden}>R0 </span>
                Librarian
                <br />
                Console
              </span>
            </Link>
            {/* 메뉴를 nav로 감싸고 이름을 붙여 스크린리더가 "사서 메뉴, 탐색"으로 찾게 합니다. */}
            <nav aria-label="사서 메뉴">
              <Menu
                theme="dark"
                mode="inline"
                selectedKeys={selected}
                // 메뉴를 누르면 좁은 화면에서는 서랍을 닫고 그 경로로 옮깁니다. void는 반환 Promise를 일부러 기다리지 않는다는 표시입니다.
                onClick={({ key }) => {
                  if (narrow) setCollapsed(true);
                  void navigate(key);
                }}
                items={MENU.map((m) => ({
                  key: m.key,
                  label:
                    // 대화 메뉴에는 읽지 않은 수 배지를 붙입니다.
                    m.key === "/messages" && unread > 0 ? (
                      <span>
                        {m.label}{" "}
                        <Badge
                          count={unread}
                          size="small"
                          // 숫자만 읽히면 뜻을 모르므로 "읽지 않은 대화 n건"으로 읽게 합니다.
                          aria-label={`읽지 않은 대화 ${unread}건`}
                        />
                      </span>
                    ) : (
                      m.label
                    ),
                }))}
              />
            </nav>
            {/* 다른 화면(검색 웹·앱)과 로고 저작자 표기 링크 */}
            <div className={s.siderFoot}>
              <a href={config.searchUrl}>이용자 검색 웹</a>
              <a href={config.appUrl}>이용자 앱</a>
              {/* rel="noreferrer": 바깥 사이트에 우리 주소를 넘기지 않습니다. */}
              <a href={LOGO_CREDIT.url} rel="noreferrer">
                {LOGO_CREDIT.text}
              </a>
            </div>
            {/* 펼쳐진 넓은 화면에서만 폭 조절 손잡이를 둡니다(키보드 ←/→로도 조절, 두 번 누르면 기본 폭). */}
            {collapsed || narrow ? null : (
              <ResizeHandle
                className={s.resize}
                value={width}
                min={SIDEBAR_WIDTH.min}
                max={SIDEBAR_WIDTH.max}
                defaultValue={SIDEBAR_WIDTH.default}
                controls={SIDER_ID}
                label="사서 메뉴 폭 조절"
                onChange={setWidth}
              />
            )}
          </Layout.Sider>
          {/* 서랍 뒤 어두운 막. 누르면 닫힙니다. 키보드 사용자는 Escape·닫기 단추를 쓰므로 막 자체는 스크린리더에서 숨깁니다. */}
          {drawerOpen ? (
            <div className={s.backdrop} aria-hidden="true" onClick={() => setCollapsed(true)} />
          ) : null}
          {/* 서랍이 열린 동안 본문 쪽은 inert로 막아 초점이 서랍 안에만 머물게 합니다(초점 가두기). */}
          <Layout className={s.inner} inert={drawerOpen}>
            <Layout.Header className={s.header}>
              {/* 좁은 화면에서만 보이는 "메뉴" 단추. aria-expanded로 열림 여부를, aria-controls로 여는 대상을 알립니다. */}
              {narrow ? (
                <Button
                  ref={toggleRef}
                  className={s.menuToggle}
                  aria-expanded={!collapsed}
                  aria-controls={SIDER_ID}
                  onClick={() => setCollapsed(false)}
                >
                  메뉴
                </Button>
              ) : null}
              <span className={s.who}>{user ? `${user.name} · 근무 중` : ""}</span>
              <Button
                onClick={() => {
                  sessions.set(null);
                  void navigate("/login");
                }}
              >
                로그아웃
              </Button>
            </Layout.Header>
            {/* 본문 바로가기의 도착점. tabIndex={-1}은 Tab 순서에는 넣지 않고 코드로만 초점을 받게 합니다. */}
            <Layout.Content id="main" tabIndex={-1} className={s.content}>
              {children}
            </Layout.Content>
          </Layout>
        </Layout>
      </div>
    </>
  );
}

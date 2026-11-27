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

const SIDER_ID = "admin-sider";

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

/**
 * 사서 콘솔 틀: 왼쪽 메뉴(경계 손잡이로 폭 조절), 머리글(사서 이름·로그아웃), 본문.
 * 좁은 화면(lg 아래)에서는 메뉴를 접고 머리글의 "메뉴" 단추로 서랍처럼 띄운다. antd 기본 접힘 단추는
 * 본문 머리글을 덮고 키보드로 닿지 않아 쓰지 않는다.
 */
export function AdminLayout({ children, unread = 0 }: { children: ReactNode; unread?: number }) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const sessions = useSessions();
  const [width, setWidth] = useSidebarWidth();
  const [collapsed, setCollapsed] = useState(false);
  // 좁은 화면 여부(antd 중단점 lg). 이때 메뉴는 본문 위에 겹치는 서랍이 된다.
  const [narrow, setNarrow] = useState(false);
  const drawerOpen = narrow && !collapsed;
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // 서랍을 열면 닫기 단추로, 닫으면 "메뉴" 단추로 초점을 옮긴다. Escape로 닫는다.
  useEffect(() => {
    if (drawerOpen) closeRef.current?.focus();
    else if (wasOpen.current) toggleRef.current?.focus();
    wasOpen.current = drawerOpen;
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCollapsed(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);
  const selected = MENU.filter((m) =>
    m.key === "/" ? location.pathname === "/" : location.pathname.startsWith(m.key),
  ).map((m) => m.key);

  return (
    <>
      <SkipLink />
      <CrtFilters />
      <Starfield horizon={false} density={120} />
      <div className={s.shell}>
        {/* 서랍이 열린 동안 가려진 안내 띠에 초점이 가지 않게 한다(감싸개는 레이아웃에 끼지 않음). */}
        <div className={s.passthrough} inert={drawerOpen}>
          <BackendStatus />
        </div>
        <Layout className={s.layout}>
          <Layout.Sider
            id={SIDER_ID}
            breakpoint="lg"
            collapsible
            collapsed={collapsed}
            collapsedWidth={0}
            trigger={null}
            width={width}
            onCollapse={setCollapsed}
            onBreakpoint={setNarrow}
            className={drawerOpen ? `${s.sider} ${s.drawer}` : s.sider}
            theme="dark"
            // 폭 0으로 접힌 메뉴 안 링크가 보이지 않는데 Tab으로 닿지 않게 한다.
            inert={collapsed}
          >
            {drawerOpen ? (
              <Button ref={closeRef} className={s.drawerClose} onClick={() => setCollapsed(true)}>
                메뉴 닫기
              </Button>
            ) : null}
            <Link to="/" className={s.brand}>
              <Logo size={44} />
              <span className={s.brandText}>
                <span className={visuallyHidden}>R0 </span>
                Librarian
                <br />
                Console
              </span>
            </Link>
            <nav aria-label="사서 메뉴">
              <Menu
                theme="dark"
                mode="inline"
                selectedKeys={selected}
                onClick={({ key }) => {
                  if (narrow) setCollapsed(true);
                  void navigate(key);
                }}
                items={MENU.map((m) => ({
                  key: m.key,
                  label:
                    m.key === "/messages" && unread > 0 ? (
                      <span>
                        {m.label}{" "}
                        <Badge
                          count={unread}
                          size="small"
                          aria-label={`읽지 않은 대화 ${unread}건`}
                        />
                      </span>
                    ) : (
                      m.label
                    ),
                }))}
              />
            </nav>
            <div className={s.siderFoot}>
              <a href={config.searchUrl}>이용자 검색 웹</a>
              <a href={config.appUrl}>이용자 앱</a>
              <a href={LOGO_CREDIT.url} rel="noreferrer">
                {LOGO_CREDIT.text}
              </a>
            </div>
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
          {drawerOpen ? (
            <div className={s.backdrop} aria-hidden="true" onClick={() => setCollapsed(true)} />
          ) : null}
          <Layout className={s.inner} inert={drawerOpen}>
            <Layout.Header className={s.header}>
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
            <Layout.Content id="main" tabIndex={-1} className={s.content}>
              {children}
            </Layout.Content>
          </Layout>
        </Layout>
      </div>
    </>
  );
}

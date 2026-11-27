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
import { type ReactNode, useState } from "react";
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

/** 사서 콘솔 틀: 왼쪽 메뉴(경계 손잡이로 폭 조절, 좁은 화면은 접힘), 머리글(사서 이름·로그아웃), 본문 */
export function AdminLayout({ children, unread = 0 }: { children: ReactNode; unread?: number }) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const sessions = useSessions();
  const [width, setWidth] = useSidebarWidth();
  const [collapsed, setCollapsed] = useState(false);
  const selected = MENU.filter((m) =>
    m.key === "/" ? location.pathname === "/" : location.pathname.startsWith(m.key),
  ).map((m) => m.key);

  return (
    <>
      <SkipLink />
      <CrtFilters />
      <Starfield horizon={false} density={120} />
      <div className={s.shell}>
        <BackendStatus />
        <Layout className={s.layout}>
          <Layout.Sider
            id={SIDER_ID}
            breakpoint="lg"
            collapsedWidth={0}
            width={width}
            onCollapse={setCollapsed}
            className={s.sider}
            theme="dark"
          >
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
                onClick={({ key }) => void navigate(key)}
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
            {collapsed ? null : (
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
          <Layout className={s.inner}>
            <Layout.Header className={s.header}>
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

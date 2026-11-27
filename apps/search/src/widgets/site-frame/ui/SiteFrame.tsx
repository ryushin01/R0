import {
  CrtFilters,
  hudButton,
  Logo,
  LOGO_CREDIT,
  SkipLink,
  Starfield,
  visuallyHidden,
} from "@r0/ui";
import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router";

import { BackendStatus, useCurrentUser, useSessions } from "@/shared/api";
import { config } from "@/shared/config";

import * as s from "./frame.css.ts";

/** 검색 웹 틀: 별 배경, 머리글(로고·메뉴·로그인), 바닥글(출처·다른 화면 축 링크) */
export function SiteFrame({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const sessions = useSessions();
  const navigate = useNavigate();
  return (
    <>
      <SkipLink />
      <CrtFilters />
      <Starfield />
      <div className={s.shell}>
        <BackendStatus />
        <header className={s.header}>
          <Link to="/" className={s.brand}>
            <Logo size={52} />
            <span className={visuallyHidden}>R0 </span>
            <span className={s.brandText}>Read Zero</span>
          </Link>
          <nav aria-label="주 메뉴" className={s.nav}>
            <NavLink to="/search" className={s.navLink}>
              검색
            </NavLink>
            <NavLink to="/my" className={s.navLink}>
              내 서재
            </NavLink>
            {user ? (
              <button
                type="button"
                className={hudButton({ size: "sm" })}
                onClick={() => {
                  sessions.set(null);
                  void navigate("/");
                }}
              >
                로그아웃
              </button>
            ) : (
              <Link to="/login" className={hudButton({ size: "sm" })}>
                로그인
              </Link>
            )}
          </nav>
        </header>
        <main id="main" className={s.main} tabIndex={-1}>
          {children}
        </main>
        <footer className={s.footer}>
          <span>R0 © 2026 · 서지 정보 Open Library·MusicBrainz(CC0), YES24</span>
          <div className={s.footerLinks}>
            <a className={s.footerLink} href={config.appUrl}>
              이용자 앱
            </a>
            <a className={s.footerLink} href={config.adminUrl}>
              사서 어드민
            </a>
            <a className={s.footerLink} href={LOGO_CREDIT.url} rel="noreferrer">
              {LOGO_CREDIT.text}
            </a>
          </div>
        </footer>
      </div>
    </>
  );
}

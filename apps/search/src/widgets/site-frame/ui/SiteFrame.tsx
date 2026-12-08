// [파일 설명] 검색 웹의 모든 페이지를 감싸는 틀: 본문 바로가기, 별 배경, 머리글(로고·메뉴·로그인), 본문, 바닥글(출처·다른 화면 링크)
// 공통 화면 요소들(@r0/ui). 여러 개를 가져올 때 Prettier가 한 줄에 하나씩 정리합니다.
import {
  CrtFilters,
  hudButton,
  Logo,
  LOGO_CREDIT,
  SkipLink,
  Starfield,
  visuallyHidden,
} from "@r0/ui";
// ReactNode: JSX로 그릴 수 있는 모든 것(요소·글자·null 등)의 타입
import type { ReactNode } from "react";
// NavLink는 지금 주소와 같은 링크에 aria-current="page"를 자동으로 붙여 줍니다(현재 메뉴 표시).
import { Link, NavLink, useNavigate } from "react-router";

import { BackendStatus, useCurrentUser, useSessions } from "@/shared/api";
import { config } from "@/shared/config";

import * as s from "./frame.css.ts";

// children: 이 틀 안쪽에 들어갈 페이지 화면
export function SiteFrame({ children }: { children: ReactNode }) {
  // 로그인한 이용자(없으면 null). 로그인·로그아웃하면 이 컴포넌트가 다시 그려집니다.
  const user = useCurrentUser();
  const sessions = useSessions();
  const navigate = useNavigate();
  return (
    // <> </>는 Fragment: 여분의 div 없이 여러 요소를 묶습니다.
    <>
      {/* 키보드 사용자가 첫 Tab에서 메뉴를 건너뛰고 본문으로 갈 수 있는 링크(WCAG 2.4.1) */}
      <SkipLink />
      {/* 제목의 CRT 번짐 효과에 쓰는 SVG 필터 정의(화면에는 보이지 않음) */}
      <CrtFilters />
      {/* 반짝이는 별 배경(canvas). 그림 파일 없이 코드로 그려 오프라인에서도 같습니다. */}
      <Starfield />
      <div className={s.shell}>
        {/* 데모·오프라인 대체일 때만 보이는 맨 위 안내 띠(데이터 초기화 버튼 포함) */}
        <BackendStatus />
        <header className={s.header}>
          <Link to="/" className={s.brand}>
            <Logo size={52} />
            {/* 눈에는 "Read Zero"만 보이지만 화면 낭독기는 "R0 Read Zero"로 읽게 숨긴 글자를 더합니다. */}
            <span className={visuallyHidden}>R0 </span>
            <span className={s.brandText}>Read Zero</span>
          </Link>
          {/* aria-label로 이 nav가 "주 메뉴"임을 알려, 한 페이지에 nav가 여럿이어도 구별되게 합니다. */}
          <nav aria-label="주 메뉴" className={s.nav}>
            <NavLink to="/search" className={s.navLink}>
              검색
            </NavLink>
            <NavLink to="/my" className={s.navLink}>
              내 서재
            </NavLink>
            {/* 로그인했으면 로그아웃 버튼, 아니면 로그인 링크 */}
            {user ? (
              <button
                type="button"
                className={hudButton({ size: "sm" })}
                // 세션을 지우면(null) 로그인 상태를 구독하던 화면들이 모두 다시 그려집니다.
                onClick={() => {
                  sessions.set(null);
                  // navigate는 Promise를 돌려주지만 기다릴 필요가 없어 void로 표시합니다.
                  void navigate("/");
                }}
              >
                로그아웃
              </button>
            ) : (
              // 다른 화면으로 "이동"하는 것은 링크(<a>)로, 그 자리에서 "동작"하는 것은 버튼으로 만듭니다.
              <Link to="/login" className={hudButton({ size: "sm" })}>
                로그인
              </Link>
            )}
          </nav>
        </header>
        {/* 본문 바로가기의 목적지. tabIndex={-1}이면 Tab 순서에는 끼지 않지만 링크로 초점을 받을 수 있습니다. */}
        <main id="main" className={s.main} tabIndex={-1}>
          {children}
        </main>
        {/* 바닥글: 서지 정보 출처 표기와 다른 화면 축(앱·어드민) 링크, 로고 저작자 표기 */}
        <footer className={s.footer}>
          <span>R0 © 2026 · 서지 정보 Open Library·MusicBrainz(CC0), YES24</span>
          <div className={s.footerLinks}>
            <a className={s.footerLink} href={config.appUrl}>
              이용자 앱
            </a>
            <a className={s.footerLink} href={config.adminUrl}>
              사서 어드민
            </a>
            {/* rel="noreferrer": 이동한 사이트에 이 페이지 주소를 넘기지 않습니다. */}
            <a className={s.footerLink} href={LOGO_CREDIT.url} rel="noreferrer">
              {LOGO_CREDIT.text}
            </a>
          </div>
        </footer>
      </div>
    </>
  );
}

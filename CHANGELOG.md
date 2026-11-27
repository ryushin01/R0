# 변경 기록

이 프로젝트의 변경은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/) 형식을 따르고, 버전은 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

## [Unreleased]

## [1.1.2] - 2026-11-27

서버 코드만 바뀝니다. 웹 화면과 이용자 앱(`apps/mobile`, 1.1.0)은 그대로입니다.

### 바뀜

- API 서버의 YES24 Open API 호출(`apps/api/src/yes24.ts`의 상품 검색·작가 정보)을 Fetch API 직접 호출에서 [ky](https://github.com/sindresorhus/ky)로 바꿈. 키 머리글(`X-Api-Key`)과 제한 시간(`YES24_TIMEOUT_MS`, 기본 4초)은 `ky.create`에 모으고, 재시도와 HTTP 오류 예외는 꺼서 이전과 같게 동작함(결과 없음 404는 빈 목록, 그 밖의 오류·시간 초과는 스냅숏으로 대신함, 키가 없으면 YES24를 부르지 않음). 테스트용 `fetcher` 주입은 ky의 `fetch` 옵션으로 유지

## [1.1.1] - 2026-11-27

웹 코드만 바뀝니다. 이용자 앱(`apps/mobile`)은 바뀌지 않아 1.1.0 그대로입니다.

### 바뀜

- 웹 API 클라이언트(`@r0/web-kit`의 `createApi`)와 서버 연결 확인(`probeServer`)의 HTTP 호출을 Fetch API 직접 호출에서 [ky](https://github.com/sindresorhus/ky)로 바꿈. 로그인 토큰은 `beforeRequest` 훅으로 붙이고, 로그인을 실어 보낸 요청이 401이면 `afterResponse` 훅에서 저장한 로그인을 지움. 재시도·기본 제한 시간·HTTP 오류 예외는 꺼서 이전과 같게 동작함(서버 확인 제한 시간 2.5초, 네트워크 오류·오류 응답·응답 형식 검증 그대로). 테스트용 `fetcher` 주입은 ky의 `fetch` 옵션으로 유지. 데모·대체 모드(MSW)와 CSP `connect-src`는 그대로
- 검색 웹 첫 화면 JS가 약 9 kB(brotli) 늘어남(119.8 → 128.6 kB, 예산 160 kB)

## [1.1.0] - 2026-11-23

이용자 앱 버전(`pubspec.yaml`·정보 화면)도 1.1.0으로 맞춥니다. 직전 `[Unreleased]`에 모아 둔 변경(YES24 검색·책소개·표지·음반 자료·장서 다양성)과 이번 RSS·대화 스트리밍을 한 릴리스로 묶었습니다.

### 추가

- 검색 웹 RSS 피드 `/feed.xml`(RSS 2.0, `<language>ko`): 도서관 공지·행사와 신착 도서를 최신순으로 냄. 빌드할 때 정적 파일로 만들어 서버가 필요 없고(`apps/search/feed-plugin.ts`), 항목마다 제목·주소(절대 주소)·guid·날짜·설명을 넣음. 이용자 정보는 나오지 않음. 페이지 `<head>`에 자동 발견 링크, 소식 장면에 "RSS 구독" 링크, `vercel.json`에서 `application/rss+xml`로 응답하고 SPA 경로 예외를 테스트로 지킴. 소식 원본(`demoNotices`)과 피드 만들기(`buildRss`·`libraryFeedItems`)는 `@r0/domain`(`feed.ts`)에서 시드와 함께 씀
- 어드민 대화 스트리밍: 데모 이용자의 자동 답이 `async function*` 제너레이터(`streamText`, `@r0/web-kit`)로 글자(이모지·조합 문자는 한 글자)마다 조금씩 나타남(최대 45조각, 약 1.3초). "동작 줄이기"를 켜면 처음부터 전체가 보이고, 스크린리더에는 전체 글이 메시지가 도착할 때 한 번만 읽힘(보이는 글은 `aria-hidden`, 전체 글은 화면 밖 글)
- YES24 Open API(`YES24_API_KEY`)로 어드민 도서 들이기 검색. 저자 역할 표시 정리, 분류를 KDC 주류로 옮김, ISBN 없는 묶음 상품은 건너뜀, 결과 없음(404)은 빈 목록으로, 장애·시간 초과는 스냅숏으로 대신함. 표지는 저장하지 않고 "표지: YES24" 표기와 상품 링크를 함께 보임
- 마이그레이션 2: `books.source`에 `yes24` 허용(이미 들인 `aladin` 행은 그대로)
- 책소개·목차·작가 소개: YES24에서 장서를 들일 때 책소개·목차를 저장하고 작가 소개를 한 번 더 받아 붙임. 책 상세에 구역으로 보임(목록 응답에는 싣지 않음). 마이그레이션 3: `books.description`·`toc`·`author_bio`
- 데모 장서 표지: `pnpm snapshot:covers`가 스냅숏 ISBN을 YES24로 조회해 `covers.json`에 표지 주소만 적음(110권 중 104권, 10권은 같은 제목·저자의 다른 판). 표지 출처를 YES24 상품 링크로 연결하고, 그림을 받지 못하면 기본 썸네일로 대신함. 앱 데모 시드에도 반영
- **음반(music) 자료 유형**: 마이그레이션 4 `books.kind`('book'|'music'), EAN-13 식별자. YES24 `MUSIC` 카테고리로 검색하고 KDC 600번대로 분류. 도서 들이기·장서 목록·책 상세·검색 웹·앱 전체에 음반 자료 유형을 반영
- **장서 다양성 확대**: YES24 큐레이션 91종(`yes24-books.json`) 추가 — 판타지·SF·라이트노벨·기술(500)·예술·음악(600)·어학(700)·문학 등 KDC 10개 주류 전반. 데모 시드 186권으로 늘림
- **기본 썸네일**: 표지를 받지 못한 도서·음반에 KDC·장르를 표시한 기본 썸네일 표시(`BookCover` 컴포넌트 — 로딩 실패도 자동 대체)

### 바뀜

- 책 상세·목록 화면을 교보문고 느낌으로: 그림자가 있는 큰 표지 무대, 저자·출판사·출간 연도를 구분선으로 잇는 줄, 분류 경로, 오른쪽 소장 현황 상자와 구역 바로가기
- 알라딘 Open API 서비스 종료(2026-10-30)로 알라딘 어댑터(`apps/api/src/aladin.ts`)와 `ALADIN_*` 환경 변수를 제거함

### 수정

- 이용자 앱 웹 빌드에 OG 이미지(`og.png`)가 빠져 공유 미리보기가 비던 문제 — OG 생성 스크립트에 앱을 더하고 이미지를 넣음

## [1.0.0] - 2026-11-22

첫 릴리스입니다. 도서관 장서 관리 서비스 R0의 세 화면 축(이용자 앱·도서관 내부 검색 웹·도서관 어드민 웹)과 API 서버를 공개 데모로 볼 수 있게 했습니다.

### 추가

- 모노레포 기반(pnpm·Turborepo·TypeScript strict·ESLint·Prettier·Vitest)과 CI
- `packages/domain`: API·토큰·실시간 메시지 스키마(zod/mini), KDC 분류·청구기호, 이용 규칙, Open Library(CC0) 실제 서지 정보 스냅숏 96권 + 들일 후보 14권
- `packages/core`: PostgreSQL·PGlite 공통 SQL 업무 로직(검색·초성 검색·필터·대출·반납·연장·예약·보관 만료·연체 정지·대화·통계·로그인·PKCE)과 경로 표
- `apps/search`: 도서관 내부 검색 웹(React 19·Vite 8·vanilla-extract·TanStack Query·React Router). stanza27 연출의 오프닝과 분류별 서가 장면, 검색(초성·띄어쓰기 무시)·분류·연도·연대·대출 가능·정렬 필터와 쪽 이동(조건은 주소에 남음), 책 상세(복본·청구기호·위치·반납 예정), 예약, 내 서재(연장·예약 취소·지난 대출), '이용자로 둘러보기'
- `apps/admin`: 도서관 어드민 웹(antd 6 다크 테마). 대시보드(합계·14일 대출·분류별 대출·연체·인기), 대출·반납 데스크(예약 보관 안내·연체 정지), 대출 현황·예약·장서·책 관리(복본 추가·상태·표지 올리기)·도서 들이기(알라딘/스냅숏)·이용자(정지 해제)·실시간 대화(WebSocket, 사진)·소식, '사서로 둘러보기'
- `apps/mobile`: 이용자 앱(Flutter). 하단 메뉴(피드·검색·내 서재·대화·정보), 검색(초성·분류·연도·대출 가능·정렬), 책 상세·예약·검색 웹 웹뷰, 내 서재(연장·예약 취소), 사서와의 대화(사진·실시간), 도서관 계정 로그인(flutter_web_auth_2 + PKCE, flutter_secure_storage), 푸시(Firebase 설정이 있을 때만). 서버가 없거나 닿지 않으면 앱에 든 시드로 동작하고 안내 띠를 보임. 글꼴·로고·앱 아이콘·스플래시를 앱에 넣고, 웹 빌드는 바깥 요청 없이 뜸. GitHub Pages 배포 워크플로
- `packages/demo`·`packages/web-kit`: 서버가 없거나 닿지 않으면 브라우저 안 PGlite(Web Worker)+MSW 데모 백엔드로 대신하고 안내 띠와 데이터 초기화를 보임, 응답 검증 API 클라이언트, 실시간 재연결, Sentry(DSN이 있을 때만)·web-vitals
- `packages/ui`: 색·글꼴 토큰, CRT 번짐 필터, HUD 버튼, 로그 패널, 별 배경, 글자 표지, 입력칸, Storybook 10(axe)
- 로고·파비콘·OG: 흰 리본 R 로고(Magnific/Freepik 무료 벡터, 저작자 표기)로 파비콘(ICO·PNG)·앱 아이콘·OG 이미지(1200×630)와 og/twitter 메타
- 검사: Vitest·Testing Library, 스토리 axe, Playwright E2E(axe·키보드·좁은 화면·CSP 헤더·네트워크 차단 오프라인, 앱 웹 빌드), flutter test(데모 규칙·위젯·접근성 기준), size-limit, Lighthouse CI, CI 작업 분리
- `apps/api`: Fastify 5 서버. PostgreSQL에 3초 안에 닿지 않으면 PGlite로 대신함, 알라딘 TTBKey가 있을 때만 알라딘 검색(실패하면 스냅숏), 표지·사진 업로드(sharp WebP, S3 호환 저장소나 로컬), WebSocket 대화, 앱 로그인 화면, 예약 도착 메일
- 요건 밖에서 더한 것: 초성·띄어쓰기 무시 검색과 관련도 정렬, 분류·연대 집계(필터 옆 권수), 예약 보관 기한(3일) 자동 만료와 다음 예약자 넘김, 연체 반납 시 대출 정지와 사서의 정지 해제, 청구기호(KDC 기반) 자동 부여, 어드민 데모의 이용자 자동 응답, 데이터 초기화 버튼, 운영과 같은 보안 헤더(CSP) E2E, 앱 웹 빌드의 접근성 트리 항상 켜기, 경로별 지연 로딩(어드민 첫 JS 44 kB)

### 배포

- 이용자 앱(Flutter 웹): GitHub Pages https://ryushin01.github.io/R0/
- 검색 웹·어드민 웹: Vercel `r0-search`·`r0-admin`(GitHub 연결, main만 배포) https://r0-search-ryushin01.vercel.app/ · https://r0-admin-ryushin01.vercel.app/

# 변경 기록

이 프로젝트의 변경은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/) 형식을 따르고, 버전은 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

## [Unreleased]

### 추가

- 모노레포 기반(pnpm·Turborepo·TypeScript strict·ESLint·Prettier·Vitest)과 CI
- `packages/domain`: API·토큰·실시간 메시지 스키마(zod/mini), KDC 분류·청구기호, 이용 규칙, Open Library(CC0) 실제 서지 정보 스냅숏 96권 + 들일 후보 14권
- `packages/core`: PostgreSQL·PGlite 공통 SQL 업무 로직(검색·초성 검색·필터·대출·반납·연장·예약·보관 만료·연체 정지·대화·통계·로그인·PKCE)과 경로 표
- `apps/api`: Fastify 5 서버. PostgreSQL에 3초 안에 닿지 않으면 PGlite로 대신함, 알라딘 TTBKey가 있을 때만 알라딘 검색(실패하면 스냅숏), 표지·사진 업로드(sharp WebP, S3 호환 저장소나 로컬), WebSocket 대화, 앱 로그인 화면, 예약 도착 메일

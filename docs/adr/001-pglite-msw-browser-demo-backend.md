# ADR-001: 서버와 같은 업무 코드를 브라우저에서 돌리는 데모 백엔드(PGlite + MSW)

- 상태: 승인됨
- 작성일: 2026-11-22

## 배경

R0는 공개 데모로 모든 화면 축을 볼 수 있어야 하고, 서버나 네트워크가 끊겨도 화면이 떠야 합니다(포트폴리오 오프라인 원칙). 그런데 공개 데모에 실제 DB 접속 정보를 넣을 수 없습니다.

## 검토한 대안

1. 화면마다 목업 데이터를 따로 두는 방식
2. 무료 공유 DB를 데모 서버에 붙이는 방식
3. 서버와 같은 SQL 업무 로직(`packages/core`)을 브라우저의 PGlite(WASM Postgres)에서 돌리고, MSW로 HTTP·WebSocket을 가로채는 방식

## 결정

3번. `packages/core`는 PostgreSQL과 PGlite 공통 SQL을 쓰고 경로 표(`createRouter`)를 서버(Fastify)와 브라우저 데모(`packages/demo`, Web Worker + MSW)가 같이 씁니다. 웹은 서버 주소(`VITE_API_URL`)가 없거나 2.5초 안에 답하지 않으면 데모 백엔드로 대신합니다.

## 이유

- 데모와 운영이 같은 코드를 써서 데모가 실제 동작을 증명하고 목업이 어긋나지 않습니다
- 서버·DB 비용과 접속 정보 노출이 없고 오프라인에서도 동작합니다
- 데이터는 브라우저(IndexedDB)에만 남아 방문자끼리 섞이지 않고 "데이터 초기화"로 되돌립니다

## 결과와 주의

- `packages/core`에는 Node 전용 API를 쓰지 않습니다(Web Crypto, jose 사용)
- PGlite·MSW 때문에 웹 번들이 커져 번들 예산(`pnpm size`)과 지연 로딩으로 관리합니다
- 앱(Flutter)은 PGlite를 못 쓰므로 `assets/demo/seed.json`을 내려받아 `DemoLibraryApi`로 동작합니다(`pnpm --filter @r0/core export:mobile-seed`)

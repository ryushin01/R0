# 시퀀스 다이어그램

R0의 주요 흐름을 시간 순서로 그립니다. 경로·권한은 [API](API.md), 서버가 없을 때의 대체 방식은 [오프라인 동작](offline.md)에 있습니다. 업무 로직은 서버(`apps/api`)와 브라우저 데모(`packages/demo`)가 같은 `packages/core`를 씁니다.

## 1. 웹이 켜질 때: 서버 확인과 데모 대체

`packages/web-kit/src/backend.ts`의 `bootBackend`입니다.

```mermaid
sequenceDiagram
    participant 웹 as 검색 웹·어드민 웹
    participant API as API 서버<br/>(apps/api)
    participant 데모 as 브라우저 데모 백엔드<br/>(packages/demo: MSW + PGlite)

    alt VITE_DEMO_MODE=1 이거나 VITE_API_URL이 없음
        웹->>데모: import("@r0/demo") 후 startDemo
        데모-->>웹: mode "demo" (같은 주소의 /api·/ws를 MSW가 가로챔)
    else VITE_API_URL이 있음
        웹->>API: GET /api/health (2.5초 제한, 재시도 없음)
        alt 제한 시간 안에 200
            API-->>웹: mode "server" (apiBase …/api, wsUrl …/ws)
        else 답이 없거나 오류
            웹->>데모: import("@r0/demo") 후 startDemo
            데모-->>웹: mode "fallback"
            웹-->>웹: role="status" 안내 "오프라인 데이터로 표시 중"
        end
    end
    Note over 웹,데모: 화면은 어느 쪽이든 같은 API를 부르고 같은 zod/mini 스키마로 응답을 확인합니다
```

## 2. 앱 로그인: OAuth 인가 코드 + PKCE

앱(`flutter_web_auth_2`)과 서버의 `apps/api/src/oauth.ts`, `packages/core/src/people.ts`(`authorize`·`exchange`)입니다. 공개 데모는 API 서버가 없어 **이용자로 둘러보기**로 들어갑니다.

```mermaid
sequenceDiagram
    actor 이용자
    participant 앱 as 이용자 앱<br/>(Flutter)
    participant 로그인 as 로그인 화면<br/>(/oauth/authorize)
    participant core as 업무 로직<br/>(packages/core)
    participant DB as PostgreSQL<br/>(없으면 PGlite)

    앱->>앱: verifier를 만들고 challenge = base64url(SHA-256(verifier))
    앱->>로그인: GET /oauth/authorize?redirect_uri=r0app://auth&code_challenge&code_challenge_method=S256&state
    로그인-->>이용자: 이용증 번호·비밀번호 폼 (요청 값은 zod로 확인, 틀리면 400)
    이용자->>로그인: POST /oauth/authorize (1분에 20번 제한)
    로그인->>core: people.authorize(이용증, 비밀번호, challenge, redirect_uri)
    core->>DB: 비밀번호 확인 후 auth_codes에 코드 저장(5분 유효)
    alt 이용증·비밀번호가 맞음
        로그인-->>앱: 302 r0app://auth?code=…&state=…
        앱->>앱: state가 보낸 값과 같은지 확인
        앱->>core: POST /api/auth/token { code, verifier, redirectUri }
        core->>DB: delete … returning (코드는 한 번만 쓰임)
        core->>core: 만료·redirectUri·SHA-256(verifier) = challenge 확인
        core-->>앱: 토큰과 이용자 정보
        앱->>앱: 토큰을 flutter_secure_storage에 저장
    else 틀림
        로그인-->>이용자: 401과 오류 문구(role="alert", aria-invalid)
    end
```

## 3. 반납과 예약 보관

사서가 어드민 대출·반납 데스크에서 반납하면 `POST /api/admin/checkin`이 `packages/core/src/circulation.ts`의 `checkin`을 부릅니다.

```mermaid
sequenceDiagram
    actor 사서
    participant 어드민 as 어드민 웹<br/>(대출·반납 데스크)
    participant core as 업무 로직<br/>(circulation.checkin)
    participant DB as PostgreSQL
    participant 메일 as 메일(SMTP)
    participant 푸시 as 푸시(push.ts)
    participant FCM as FCM HTTP v1

    사서->>어드민: 등록번호 입력 후 반납
    어드민->>core: POST /api/admin/checkin { copyId }
    core->>DB: BEGIN
    core->>DB: 열린 대출을 찾아 returned_at 기록
    alt 연체
        core->>DB: 늦은 일수만큼 이용자 정지(이미 더 긴 정지면 그대로)
    end
    core->>DB: 같은 책의 가장 먼저 건 대기 예약 하나
    alt 대기 예약이 있음
        core->>DB: 예약 ready(보관 기한 RULES.holdDays), 복본 held
        core-)메일: hooks.onReservationReady (기다리지 않음)
        core-)푸시: 같은 훅 (기다리지 않음)
    else 없음
        core->>DB: 복본 available(서가로)
    end
    core->>DB: COMMIT
    core-->>어드민: { loan, heldFor }
    어드민-->>사서: 반납 결과와 "예약자 보관" 안내
    Note over 메일: SMTP_URL이 없으면 보내지 않고 로그에만 남깁니다. 실패해도 반납은 끝난 상태입니다
    opt FCM_* 설정과 그 이용자의 기기가 있음
        푸시->>DB: devices에서 이용자의 기기 조회
        푸시->>FCM: 접근 토큰(없거나 만료 직전이면 새로 받음)
        loop 기기마다
            푸시->>FCM: messages:send { fid, notification }
            alt 404 UNREGISTERED
                FCM-->>푸시: 등록 해제
                푸시->>DB: 그 기기만 삭제
            else 그 밖의 오류
                FCM-->>푸시: 로그만 남기고 기기는 유지
            end
        end
    end
```

보관 중인 복본은 그 예약자만 빌릴 수 있고(`checkout`), 보관 기한 만료와 정지 해제는 서버가 10분마다(`circulation.maintenance`) 처리합니다.

로그아웃하면 앱이 로그인 토큰이 있는 동안 `DELETE /api/me/devices`로 이 기기의 등록을 지우고(본인 것만) FCM 등록을 해제합니다. 실패해도 로그아웃은 끝납니다.

## 4. 실시간 대화

이용자(앱)와 사서(어드민 웹)의 1:1 대화입니다. 서버는 `apps/api/src/realtime.ts`의 허브, 데모는 MSW가 같은 메시지를 주고받습니다.

```mermaid
sequenceDiagram
    actor 이용자
    participant 앱 as 이용자 앱
    participant 허브 as 실시간 허브<br/>(GET /ws?token=)
    participant core as 업무 로직<br/>(messages)
    participant 어드민 as 어드민 웹(사서)

    앱->>허브: WebSocket 연결(토큰은 주소에, 머리글을 못 붙여서)
    alt 토큰이 없거나 틀림
        허브-->>앱: error 후 닫힘 코드 4401
    else 맞음
        허브-->>앱: { type: "ready", role }
    end
    이용자->>앱: 메시지(사진은 먼저 POST /api/uploads?kind=chat)
    앱->>허브: { type: "message.send", body, imageUrl }
    허브->>허브: clientEventSchema(zod/mini)로 확인, 틀리면 error
    허브->>core: messages.send(actor, …)
    core->>core: 저장 후 hooks.onMessage
    core-->>허브: message
    허브-->>앱: { type: "message.new" } (그 이용자의 모든 연결)
    허브-->>어드민: { type: "message.new" } (모든 사서)
    어드민->>허브: { type: "thread.read", patronId }
    허브-->>앱: { type: "thread.read", patronId, by }
```

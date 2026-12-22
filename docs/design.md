# 디자인 메모

R0의 세 화면 축은 [stanza27.com](https://stanza27.com/)(Luca Mattiuzzo)의 화면 구성과 연출을 따릅니다. 사이트 주인에게 사용 허락을 받았고, 그 사이트의 글꼴 파일·제3자 사진·문구·로고는 쓰지 않았습니다. 같은 효과를 R0 코드로 다시 만들었습니다.

## 따라 한 것

| 레퍼런스                                              | R0 구현                                                                                           |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 검은 우주, 반짝이는 별, 아래에서 떠오르는 행성 테두리 | `Starfield`(canvas 별 + CSS 원형 그라데이션 행성, 움직임 줄이기면 정지)                           |
| 넓은 자간 대문자 제목, 빨강·파랑이 어긋난 CRT 번짐    | `crtTitle`(SVG 필터 `#r0-crt-title`: 채널 분리·이동·흐림·합성), Signika 400, 자간 0.42em          |
| 얼음빛 글자 `#c6f5ff`와 위아래 잔상·푸른 번짐         | `vars.shadow.log`(7·14px 잔상 + 0.25·0.9·1.2em 번짐)                                              |
| LOG 01/06 머리글(네모 점)과 빗금 막대                 | `LogPanel`(머리글은 장식이라 화면 낭독기에서 숨기고 제목을 따로 둠, 좁은 화면에서 막대는 가로로)  |
| 모서리 꺾쇠 버튼, 마우스를 올리면 테두리 전체로 자람  | `hudButton`(왼쪽 위·오른쪽 아래 `::before/::after`, 0.3s cubic-bezier(.2,.7,.3,1), 초점에도 같음) |
| 장면마다 기운 홀로그램 패널, 화면에 들어오면 떠오름   | 검색 웹 첫 화면의 서가 장면(`Scene`: rotateX/Y, IntersectionObserver)                             |
| 아래 가운데 마우스 모양 '다음 장면' 버튼              | `ScrollCue`(다음 장면으로 스크롤, 움직임 줄이기면 즉시 이동)                                      |
| 작은 대문자 바닥글(왼쪽 저작 표기, 오른쪽 링크)       | 검색 웹 바닥글(서지 출처, 다른 화면 축, 로고 출처)                                                |
| 로딩 문구 "the landscape is loading"                  | 오프닝 "서가를 불러오는 중"(데모 백엔드 준비 동안)                                                |

## 디자인 토큰

웹 공통 토큰은 `packages/ui/src/theme.css.ts`(vanilla-extract `createGlobalTheme`, `vars.*`)에 있고, 어드민의 antd 테마(`apps/admin/src/app/shell/theme.ts`, 다크·반경 0·대표색 `#7fdcf0`)와 앱(`apps/mobile/lib/app/theme.dart`)이 같은 색을 씁니다.

| 토큰                                | 값                                                        | 쓰임                                |
| ----------------------------------- | --------------------------------------------------------- | ----------------------------------- |
| `color.bg` · `bgRaised`             | `#05080b` · `#0b0f14`                                     | 바탕, 떠 있는 면                    |
| `color.text` · `textBright`         | `#c6f5ff` · `#effdff`                                     | 얼음빛 글자, 강조 글자              |
| `color.textDim`                     | `rgba(235, 215, 210, 0.78)`                               | 보조 글자(바탕 대비 7:1 이상)       |
| `color.panel` · `panelStrong`       | `rgba(174, 244, 251, 0.06)` · `0.12`                      | 패널 바탕                           |
| `color.line` · `lineStrong`         | `rgba(233, 230, 226, 0.22)` · `rgba(198, 245, 255, 0.55)` | 구분선, 강한 테두리                 |
| `color.accent` · `glow`             | `#f0b49a` · `#2ea0d2`                                     | 강조, 푸른 번짐                     |
| `color.ok` · `warn` · `danger`      | `#9ff0c4` · `#ffd88a` · `#ffb4a8`                         | 대출 가능·주의·오류(글자와 함께 씀) |
| `shadow.log` · `soft` · `insetGlow` | 위아래 잔상 + 푸른 번짐                                   | LOG 글자, 부드러운 빛, 안쪽 빛      |
| `ease.out`                          | `cubic-bezier(0.2, 0.7, 0.3, 1)`                          | 꺾쇠 버튼 등 움직임                 |
| `size.tap` · `content`              | `44px` · `1120px`                                         | 조작 크기(WCAG 권장), 본문 최대 폭  |

글꼴은 화면마다 `@r0/ui/fonts/*`가 `--r0-font-body`·`--r0-font-display`를 정합니다: 검색 웹 Signika + 카카오 작은글씨(+Pretendard), 어드민 Overpass + Stylish(+Pretendard), 앱 Varela Round + Pretendard(`apps/mobile/assets/fonts`). 고정폭은 운영체제 글꼴(`ui-monospace`)입니다.

## 화면 축별 적용

- 검색 웹: 레퍼런스의 장면 흐름을 그대로 — 오프닝 제목과 검색칸, 아래로 분류(KDC)별 서가 장면, 신착, 소식.
- 어드민 웹: 업무 화면이라 antd 표·폼을 쓰되 다크 테마 색·0 반경·Overpass+Stylish 글꼴과 HUD 머리글(LOG 라벨), 로그인 화면은 오프닝 연출.
- 앱(Flutter): 같은 색·글꼴·HUD 머리글·꺾쇠 버튼을 위젯으로 옮기고, 별 배경을 CustomPainter로 그립니다.

## 접근성 보정

- 글자 대비: 본문 보조색 `rgba(235,215,210,.78)`(바탕 대비 7:1 이상), antd 기본 버튼 글자는 어두운 색(`colorTextLightSolid`)으로 바꿔 밝은 청록 바탕에서도 4.5:1 이상.
- 색만으로 구분하지 않기: 대출 가능·연체·예약은 글로 함께 적습니다.
- 움직임 줄이기: 별 반짝임·장면 떠오름·스크롤 애니메이션을 끕니다.

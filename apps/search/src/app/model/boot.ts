// [파일 설명] 검색 웹이 시작할 때 한 번 하는 준비(서버 연결 확인·데모 대체·세션·측정)를 정의합니다.
// createBoot는 두 앱(검색·어드민)이 함께 쓰는 준비 함수 공장입니다(@r0/web-kit).
import { createBoot } from "@r0/web-kit";

// 빌드할 때 정해지는 설정(VITE_* 환경 변수)을 모아 둔 객체입니다.
import { config } from "@/shared/config";

// boot()를 몇 번 부르든 같은 Promise를 돌려주므로, React가 화면을 다시 그려도 준비는 한 번만 일어납니다.
export const boot = createBoot({
  // 측정(Sentry 태그)·데모 DB 이름(r0-search-demo)·세션 저장 키(r0.search.session)를 정하는 앱 이름입니다.
  app: "search",
  // 오류 수집 주소. 없으면 Sentry 코드를 아예 내려받지 않습니다.
  sentryDsn: config.sentryDsn,
  // 공개 데모 빌드인지(true면 서버를 확인하지 않고 바로 브라우저 안 데모 백엔드를 씁니다).
  demo: config.demo,
  // 서버 주소. 비어 있으면 데모, 있지만 닿지 않으면 오프라인 대체로 동작합니다.
  apiUrl: config.apiUrl,
  // 앱이 올라간 기준 경로(Vite의 BASE_URL). 데모의 서비스 워커 파일 주소를 만들 때 씁니다.
  baseUrl: config.baseUrl,
  // 준비에 실패하면(예: 브라우저 저장소가 막힘) 오프닝 화면에 보일 안내입니다.
  failText: "도서관 데이터를 준비하지 못했습니다. 새로 고침해 주세요.",
});

// [파일 설명] 사서 콘솔이 시작할 때 한 번 하는 준비. 검색 웹과 같은 createBoot(@r0/web-kit)를 어드민 설정으로 만듭니다.
import { createBoot } from "@r0/web-kit";

import { config } from "@/shared/config";

// 서버 연결(안 되면 데모 백엔드)·세션·측정을 준비합니다. 여러 번 불러도 같은 Promise를 돌려주므로 한 번만 준비합니다.
export const boot = createBoot({
  // 앱 이름: 데모 DB·세션 저장 키·측정 태그를 검색 웹과 나눕니다.
  app: "admin",
  sentryDsn: config.sentryDsn,
  demo: config.demo,
  apiUrl: config.apiUrl,
  baseUrl: config.baseUrl,
  // 데모에서 사서 대화에 가상 이용자가 자동으로 답하게 합니다(혼자 둘러봐도 대화 흐름을 볼 수 있게).
  autoReply: true,
  failText: "사서 콘솔을 준비하지 못했습니다. 새로 고침해 주세요.",
});

import { createBoot } from "@r0/web-kit";

import { config } from "@/shared/config";

/** 서버 연결(안 되면 데모 백엔드)·세션·측정을 준비한다. 여러 번 불러도 한 번만 준비한다. */
export const boot = createBoot({
  app: "admin",
  sentryDsn: config.sentryDsn,
  demo: config.demo,
  apiUrl: config.apiUrl,
  baseUrl: config.baseUrl,
  autoReply: true,
  failText: "사서 콘솔을 준비하지 못했습니다. 새로 고침해 주세요.",
});

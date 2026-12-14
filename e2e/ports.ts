// E2E가 띄우는 로컬 서버의 포트와 주소. 다른 작업이 같은 포트를 쓰고 있으면 E2E_PORT_BASE로 통째로 옮긴다
// (예: E2E_PORT_BASE=4120 pnpm e2e). 정하지 않으면 전과 같은 4173부터다.
const base = Number(process.env.E2E_PORT_BASE ?? 4173);

export const PORTS = {
  // 검색 웹·어드민 데모 빌드
  search: base,
  admin: base + 1,
  // Flutter 웹 빌드(있으면)
  app: base + 2,
  // 서버 주소가 닿지 않는 대체 빌드(검색 웹)
  fallback: base + 10,
  // 보안 헤더(_headers)와 함께 띄운 검색 웹
  headers: base + 17,
  // Storybook 정적 빌드(있으면)
  storybook: base + 19,
} as const;

const url = (port: number) => `http://localhost:${String(port)}`;

export const SEARCH_URL = url(PORTS.search);
export const ADMIN_URL = url(PORTS.admin);
export const APP_URL = url(PORTS.app);
export const FALLBACK_URL = url(PORTS.fallback);
export const HEADERS_URL = url(PORTS.headers);
export const STORYBOOK_URL = url(PORTS.storybook);

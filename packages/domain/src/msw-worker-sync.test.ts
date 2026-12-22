// 두 웹(검색·어드민)의 public/mockServiceWorker.js가 설치된 MSW와 같은 버전으로 만들어졌는지 확인합니다.
// MSW를 올리고 워커 파일을 다시 만들지 않으면 공개 데모 콘솔에 "different version of MSW" 경고가 뜨고,
// 브라우저 안 데모 백엔드가 맞지 않는 워커로 요청을 가로채게 됩니다(다시 만들기: pnpm --filter @r0/demo msw:init).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";
import * as z from "zod/mini";

const root = resolve(import.meta.dirname, "../../..");

/** packages/demo가 설치한 msw의 버전 */
function installedMsw(): string {
  const manifest = resolve(root, "packages/demo/node_modules/msw/package.json");
  return z.object({ version: z.string() }).parse(JSON.parse(readFileSync(manifest, "utf8")))
    .version;
}

/** 워커 파일 안의 `const PACKAGE_VERSION = '…'` 값 */
function workerVersion(app: string): string | undefined {
  const source = readFileSync(resolve(root, "apps", app, "public/mockServiceWorker.js"), "utf8");
  return /const PACKAGE_VERSION = '([^']+)'/.exec(source)?.[1];
}

describe("MSW 워커 파일", () => {
  it.each(["search", "admin"])("%s 웹의 워커가 설치된 MSW 버전과 같다", (app) => {
    expect(workerVersion(app)).toBe(installedMsw());
  });
});

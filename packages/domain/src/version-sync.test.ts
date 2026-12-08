import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";
import * as z from "zod/mini";

const root = resolve(import.meta.dirname, "../../..");
const manifestSchema = z.object({ name: z.optional(z.string()), version: z.string() });

function readVersion(dir: string): string {
  return manifestSchema.parse(JSON.parse(readFileSync(resolve(root, dir, "package.json"), "utf8")))
    .version;
}

function workspaceDirs(): string[] {
  const groups = ["apps", "packages"];
  const dirs = groups.flatMap((group) =>
    readdirSync(resolve(root, group), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `${group}/${entry.name}`),
  );
  return [...dirs, "e2e"].filter((dir) => {
    try {
      readVersion(dir);
      return true;
    } catch {
      return false;
    }
  });
}

describe("워크스페이스 버전", () => {
  it("루트와 모든 앱·패키지의 version이 같다", () => {
    const rootVersion = readVersion(".");
    const versions = Object.fromEntries(workspaceDirs().map((dir) => [dir, readVersion(dir)]));
    for (const [dir, version] of Object.entries(versions)) {
      expect(version, `${dir}의 version이 루트(${rootVersion})와 다름`).toBe(rootVersion);
    }
  });

  it("README 버전 배지가 루트 version과 같다", () => {
    const readme = readFileSync(resolve(root, "README.md"), "utf8");
    const badge = /badge\/version-([0-9.]+)-/.exec(readme);
    expect(badge?.[1]).toBe(readVersion("."));
  });

  // 앱은 웹과 따로 버전을 매긴다(앱이 바뀔 때만 pubspec.yaml을 올림). 정보 화면 글자가 pubspec과 같아야 한다.
  it("앱 정보 화면의 버전이 pubspec.yaml 버전과 같다", () => {
    const pubspec = readFileSync(resolve(root, "apps/mobile/pubspec.yaml"), "utf8");
    const appVersion = /^version:\s*([0-9.]+)\+/m.exec(pubspec)?.[1];
    const info = readFileSync(resolve(root, "apps/mobile/lib/ui/pages/info_page.dart"), "utf8");
    const shown = /'R0 v([0-9.]+)'/.exec(info)?.[1];
    expect(appVersion).toBeDefined();
    expect(shown).toBe(appVersion);
  });
});

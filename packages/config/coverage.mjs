// 커버리지(@vitest/coverage-v8) 공통 설정. `vitest run --coverage`일 때만 잰다.
// 기준(thresholds)은 패키지마다 정한다: 로직 계층(domain·core·web-kit·api)은 줄·문장 80% 이상,
// 모든 패키지는 지금 값(정수로 내림) 아래로 내려가지 않게 한다. 값을 올렸으면 기준도 올린다.
export function coverage(thresholds, options = {}) {
  return {
    provider: "v8",
    // 테스트가 불러오지 않은 파일도 0%로 세도록 소스 전체를 넣는다.
    include: options.include ?? ["src/**/*.{ts,tsx}"],
    exclude: [
      "**/*.test.{ts,tsx}",
      "**/*.stories.tsx",
      "**/*.css.ts",
      "**/test-setup.ts",
      "**/*.d.ts",
      ...(options.exclude ?? []),
    ],
    reporter: ["text-summary", "json-summary"],
    reportsDirectory: "coverage",
    thresholds,
  };
}

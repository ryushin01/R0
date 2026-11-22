import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

/** FSD 구조 검사(pnpm lint 안에서 돈다) */
export default defineConfig([
  ...fsd.configs.recommended,
  {
    // 테스트와 스토리는 슬라이스 밖에서 쓰지 않으므로 공개 API 검사에서 뺀다.
    ignores: ["**/*.test.ts", "**/*.test.tsx", "**/*.stories.tsx"],
  },
]);

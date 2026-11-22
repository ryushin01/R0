import { baseConfig } from "@r0/config/eslint";

export default [
  ...baseConfig({ node: true }),
  { ignores: ["test-results/**", "playwright-report/**"] },
];

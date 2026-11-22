import type { StorybookConfig } from "@storybook/react-vite";

/** R0 공통 화면 요소 Storybook. 컴포넌트 옆의 *.stories.tsx를 모은다. */
const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y", "@storybook/addon-vitest"],
  framework: { name: "@storybook/react-vite", options: {} },
  core: { disableTelemetry: true },
  async viteFinal(viteConfig) {
    const { vanillaExtract } = await import("@r0/config/vanilla-extract");
    return { ...viteConfig, plugins: [...(viteConfig.plugins ?? []), vanillaExtract()] };
  },
};

export default config;

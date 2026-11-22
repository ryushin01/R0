import { baseConfig } from "@r0/config/eslint";

export default [...baseConfig({ react: true }), { ignores: ["storybook-static/**"] }];

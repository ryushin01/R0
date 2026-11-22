import { baseConfig } from "@r0/config/eslint";
import { fsdConfig } from "@r0/config/eslint-fsd";

export default [...baseConfig({ react: true }), ...fsdConfig(import.meta.dirname)];

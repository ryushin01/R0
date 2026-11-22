import type { Plugin } from "vite";

/** vanilla-extract Vite 플러그인(의존성 안의 *.css.js는 건너뜀) */
export declare function vanillaExtract(options?: Record<string, unknown>): Plugin[];

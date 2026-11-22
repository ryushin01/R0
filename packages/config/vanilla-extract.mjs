// vanilla-extract Vite 플러그인을 우리 소스(.css.ts)에만 쓰도록 감싼다.
// 그대로 쓰면 의존성 안의 *.css.js(예: @sentry/feedback)까지 스타일 파일로 처리하다 빌드가 멈춘다.
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";

const isOurs = (id) => typeof id === "string" && !id.includes("/node_modules/");

function guard(hook) {
  if (!hook) return hook;
  if (typeof hook === "function") {
    return function (code, id, ...rest) {
      const target = typeof id === "string" ? id : code;
      if (typeof target === "string" && /\.css\.(js|mjs|cjs)/.test(target) && !isOurs(target))
        return null;
      return hook.call(this, code, id, ...rest);
    };
  }
  return { ...hook, handler: guard(hook.handler) };
}

export function vanillaExtract(options) {
  return vanillaExtractPlugin(options).map((plugin) => ({
    ...plugin,
    transform: guard(plugin.transform),
    load: plugin.load
      ? typeof plugin.load === "function"
        ? function (id, ...rest) {
            if (/\.css\.(js|mjs|cjs)/.test(id) && !isOurs(id)) return null;
            return plugin.load.call(this, id, ...rest);
          }
        : plugin.load
      : undefined,
  }));
}

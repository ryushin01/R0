// 커밋할 때 바뀐 파일에만 ESLint(--fix)와 Prettier를 돌린다. ESLint 설정은 패키지마다 있어서 파일을 패키지별로 묶는다.
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const quote = (file) => JSON.stringify(file);

function packageOf(file) {
  let dir = path.dirname(file);
  while (dir.startsWith(root) && dir !== root) {
    if (existsSync(path.join(dir, "eslint.config.mjs"))) return dir;
    dir = path.dirname(dir);
  }
  return null;
}

export default {
  "*": (files) => [`prettier --write --ignore-unknown ${files.map(quote).join(" ")}`],
  "*.{ts,tsx,js,jsx,mjs,cjs}": (files) => {
    const groups = new Map();
    for (const file of files) {
      const dir = packageOf(file);
      if (dir) groups.set(dir, [...(groups.get(dir) ?? []), file]);
    }
    // --no-warn-ignored: ESLint가 무시하는 파일(예: MSW가 만드는 public/mockServiceWorker.js)이 바뀌어도
    // "ignored" 경고 하나로 --max-warnings 0에 걸려 커밋이 막히지 않게 한다.
    return [...groups].map(
      ([dir, list]) =>
        `pnpm --dir ${quote(dir)} exec eslint --fix --no-warn-ignored --max-warnings 0 ${list.map(quote).join(" ")}`,
    );
  },
};

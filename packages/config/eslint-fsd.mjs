// Feature-Sliced Design 경계 규칙. 앱의 src 폴더를 읽어 슬라이스마다 규칙을 만든다.
// 위 계층은 아래 계층만 가져오고, 같은 계층의 다른 슬라이스는 가져오지 않으며,
// 슬라이스 밖에서는 공개 API(index.ts)로만 가져온다. 폴더 구조는 Steiger가 따로 검사한다.
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const LAYERS = ["shared", "entities", "features", "widgets", "pages", "app"];
const SLICED = ["entities", "features", "widgets", "pages"];

const pattern = (regex, message) => ({ regex, message });

function publicApi(layer) {
  if (layer === "entities") {
    return pattern(
      "^@/entities/[^/]+/(?!@x/[^/]+$).+",
      "엔티티는 공개 API(@/entities/<이름>, /@x/<소비자>)로만 가져옵니다.",
    );
  }
  return pattern(`^@/${layer}/[^/]+/.+`, `${layer}는 공개 API(@/${layer}/<이름>)로만 가져옵니다.`);
}

function rulesFor(layer, slice) {
  const index = LAYERS.indexOf(layer);
  const upper = LAYERS.slice(index + 1);
  const patterns = [
    ...upper.map((u) =>
      pattern(`^@/${u}(/|$)`, `${layer}에서 위 계층(${u})을 가져올 수 없습니다.`),
    ),
    ...SLICED.filter((l) => LAYERS.indexOf(l) < index).map(publicApi),
  ];
  if (slice) {
    if (layer === "entities") {
      patterns.push(
        pattern(
          `^@/entities/(?!${slice}(/|$))[^/]+$`,
          "다른 엔티티는 @x 공개 API(@/entities/<이름>/@x/<이 엔티티>)로만 가져옵니다.",
        ),
      );
    } else {
      patterns.push(
        pattern(
          `^@/${layer}/(?!${slice}(/|$))`,
          `같은 계층(${layer})의 다른 슬라이스를 가져올 수 없습니다. 위 계층에서 조합하세요.`,
        ),
      );
    }
    patterns.push(
      pattern(`^@/${layer}/${slice}(/|$)`, "슬라이스 안에서는 상대 경로로 가져옵니다."),
    );
    patterns.push(pattern("^(\\.\\./){3,}", "슬라이스 밖으로 나가는 상대 경로는 쓰지 않습니다."));
  }
  return { "no-restricted-imports": ["error", { patterns }] };
}

function subdirs(dir) {
  return existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
    : [];
}

/** @param {string} appDir 앱 폴더 (import.meta.dirname) */
export function fsdConfig(appDir) {
  const src = path.join(appDir, "src");
  const blocks = [
    { files: ["src/shared/**"], rules: rulesFor("shared", null) },
    { files: ["src/app/**"], rules: rulesFor("app", null) },
  ];
  for (const layer of SLICED) {
    for (const slice of subdirs(path.join(src, layer))) {
      blocks.push({ files: [`src/${layer}/${slice}/**`], rules: rulesFor(layer, slice) });
    }
  }
  return blocks;
}

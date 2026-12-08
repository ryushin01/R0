// [파일 설명] 사서 메뉴(왼쪽 사이드바) 폭. 손잡이로 정한 폭을 이 브라우저(localStorage)에 남겨 다음에도 같은 폭으로 엽니다.
import { useCallback, useState } from "react";
import * as z from "zod/mini";

export const SIDEBAR_WIDTH = { min: 184, max: 360, default: 232 } as const;
// localStorage에 저장할 때 쓰는 이름
export const SIDEBAR_WIDTH_KEY = "r0.admin.sidebarWidth";

// 폭을 정수로 반올림하고 최소~최대 범위 안으로 맞춥니다.
const clamp = (w: number) =>
  Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, Math.round(w)));

// 저장소 값은 사용자가 고칠 수도 있는 외부 입력이므로 양의 정수인지 검증하고(coerce: 글자를 숫자로 바꿔 봄), 범위 밖이면 잘라 냅니다.
const stored = z.coerce.number().check(z.int(), z.positive());

// 저장한 폭을 읽습니다. 없거나 망가졌으면 기본 폭. 테스트에서 가짜 저장소를 넣을 수 있게 storage를 인자로 받습니다.
export function readSidebarWidth(storage: Storage | undefined): number {
  try {
    const raw = storage?.getItem(SIDEBAR_WIDTH_KEY);
    // 저장한 적이 없음(== null은 null과 undefined를 함께 확인)
    if (raw == null) return SIDEBAR_WIDTH.default;
    const parsed = stored.safeParse(raw);
    return parsed.success ? clamp(parsed.data) : SIDEBAR_WIDTH.default;
    // 사생활 보호 모드 등에서 저장소 접근이 막히면 예외가 나므로 잡아서 기본 폭을 씁니다.
  } catch {
    return SIDEBAR_WIDTH.default; // 저장소를 막아 둔 브라우저
  }
}

// 기본 폭이면 저장할 필요가 없어 지우고, 아니면 글자로 저장합니다.
function writeSidebarWidth(storage: Storage | undefined, width: number) {
  try {
    if (width === SIDEBAR_WIDTH.default) storage?.removeItem(SIDEBAR_WIDTH_KEY);
    else storage?.setItem(SIDEBAR_WIDTH_KEY, String(width));
  } catch {
    // 저장하지 못해도 지금 화면의 폭은 바뀝니다(빈 catch에 까닭을 남김).
  }
}

// 서버 렌더링·테스트처럼 window가 없는 곳에서도 깨지지 않게 합니다.
const browserStorage = () => (typeof window === "undefined" ? undefined : window.localStorage);

// 사이드바 폭 상태: 바꾸면 범위 안으로 맞추고 브라우저에 저장합니다. [값, 바꾸기 함수] 꼴로 돌려줍니다.
export function useSidebarWidth(): [number, (width: number) => void] {
  // useState에 함수를 넘기면 첫 렌더링 때 한 번만 저장소를 읽습니다(게으른 초기화).
  const [width, setWidth] = useState(() => readSidebarWidth(browserStorage()));
  // useCallback: 함수를 한 번만 만들어, 이 함수를 받는 자식이 불필요하게 다시 그려지지 않게 합니다.
  const update = useCallback((next: number) => {
    const w = clamp(next);
    setWidth(w);
    writeSidebarWidth(browserStorage(), w);
  }, []);
  return [width, update];
}

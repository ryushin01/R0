// 사서 메뉴(왼쪽 사이드바) 폭. 손잡이로 정한 폭을 이 브라우저에 남긴다.
import { useCallback, useState } from "react";
import * as z from "zod/mini";

export const SIDEBAR_WIDTH = { min: 184, max: 360, default: 232 } as const;
export const SIDEBAR_WIDTH_KEY = "r0.admin.sidebarWidth";

const clamp = (w: number) =>
  Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, Math.round(w)));

// 저장소 값은 외부 입력이므로 숫자인지 검증하고, 범위 밖이면 잘라 낸다.
const stored = z.coerce.number().check(z.int(), z.positive());

/** 저장한 폭을 읽는다. 없거나 망가졌으면 기본 폭 */
export function readSidebarWidth(storage: Storage | undefined): number {
  try {
    const raw = storage?.getItem(SIDEBAR_WIDTH_KEY);
    if (raw == null) return SIDEBAR_WIDTH.default;
    const parsed = stored.safeParse(raw);
    return parsed.success ? clamp(parsed.data) : SIDEBAR_WIDTH.default;
  } catch {
    return SIDEBAR_WIDTH.default; // 저장소를 막아 둔 브라우저
  }
}

function writeSidebarWidth(storage: Storage | undefined, width: number) {
  try {
    if (width === SIDEBAR_WIDTH.default) storage?.removeItem(SIDEBAR_WIDTH_KEY);
    else storage?.setItem(SIDEBAR_WIDTH_KEY, String(width));
  } catch {
    // 저장하지 못해도 지금 화면의 폭은 바뀐다
  }
}

const browserStorage = () => (typeof window === "undefined" ? undefined : window.localStorage);

/** 사이드바 폭 상태: 바꾸면 범위 안으로 맞추고 브라우저에 저장한다 */
export function useSidebarWidth(): [number, (width: number) => void] {
  const [width, setWidth] = useState(() => readSidebarWidth(browserStorage()));
  const update = useCallback((next: number) => {
    const w = clamp(next);
    setWidth(w);
    writeSidebarWidth(browserStorage(), w);
  }, []);
  return [width, update];
}

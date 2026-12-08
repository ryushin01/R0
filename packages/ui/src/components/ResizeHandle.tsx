import { type KeyboardEvent, type PointerEvent, useRef } from "react";

import * as s from "./resize.css.ts";

export interface ResizeHandleProps {
  /** 지금 폭(px) */
  value: number;
  min: number;
  max: number;
  /** 더블클릭·Enter로 돌아갈 기본 폭 */
  defaultValue: number;
  /** 화살표 한 번에 바뀌는 폭(Shift를 누르면 네 배) */
  step?: number;
  /** 폭을 바꾸는 영역의 id(aria-controls) */
  controls: string;
  /** 스크린리더가 읽을 이름 */
  label: string;
  onChange: (width: number) => void;
  className?: string;
}

/** 끄는 동안 손잡이 밖으로 나가도 포인터를 놓치지 않게 붙잡는다(지원하지 않는 환경은 건너뜀). */
function capture(el: HTMLElement, pointerId: number, on: boolean) {
  try {
    if (on) el.setPointerCapture(pointerId);
    else if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
  } catch {
    // 포인터 캡처가 없는 환경(일부 테스트 환경 등)
  }
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));

/**
 * 옆 영역의 폭을 바꾸는 손잡이(ARIA 창 나누기 패턴, role="separator").
 * 포인터(마우스·터치·펜)로 끌거나, 초점을 두고 ←/→(Shift는 크게)·Home/End로 조절한다.
 * 더블클릭이나 Enter는 기본 폭으로 되돌린다. 보이는 선은 가늘지만 맞힘 영역은 24px이다.
 */
export function ResizeHandle({
  value,
  min,
  max,
  defaultValue,
  step = 16,
  controls,
  label,
  onChange,
  className,
}: ResizeHandleProps) {
  // 끌기 시작한 포인터·위치·폭을 기억합니다. 화면에 그릴 값이 아니라 ref에 둡니다.
  const drag = useRef<{ pointerId: number; startX: number; startValue: number } | null>(null);
  const set = (next: number) => {
    const width = clamp(next, min, max);
    // 범위 안으로 맞춘 폭이 지금과 다를 때만 알립니다.
    if (width !== value) onChange(width);
  };

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    // Shift를 누르면 네 배씩
    const big = e.shiftKey ? step * 4 : step;
    const next =
      e.key === "ArrowLeft"
        ? value - big
        : e.key === "ArrowRight"
          ? value + big
          : e.key === "Home"
            ? min
            : e.key === "End"
              ? max
              : e.key === "Enter"
                ? defaultValue
                : null;
    // 다른 키는 기본 동작(Tab 이동 등)을 그대로 둡니다.
    if (next === null) return;
    e.preventDefault();
    set(next);
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    // 주 버튼(왼쪽 클릭·터치)만
    if (e.button !== 0) return;
    e.preventDefault(); // 끄는 동안 글자가 선택되지 않게
    capture(e.currentTarget, e.pointerId, true);
    // 끌기 시작하면 손잡이에 초점을 주어 이어서 키보드로도 조절할 수 있게 합니다.
    e.currentTarget.focus();
    drag.current = { pointerId: e.pointerId, startX: e.clientX, startValue: value };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    // 끌기를 시작한 그 포인터의 움직임만 받습니다(멀티터치 대비).
    if (d?.pointerId !== e.pointerId) return;
    // 시작 폭 + 움직인 가로 거리
    set(d.startValue + (e.clientX - d.startX));
  }

  function end(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== e.pointerId) return;
    drag.current = null;
    capture(e.currentTarget, e.pointerId, false);
  }

  return (
    <div
      // role="separator" + aria-value*: 스크린리더가 "사서 메뉴 폭 조절, 232픽셀"처럼 읽고 조절할 수 있는 창 나누기로 알립니다.
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-controls={controls}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={`${value}픽셀`}
      // 키보드로 초점을 받을 수 있게
      tabIndex={0}
      className={className ? `${s.handle} ${className}` : s.handle}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onDoubleClick={() => set(defaultValue)}
    />
  );
}

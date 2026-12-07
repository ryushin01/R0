import { assignInlineVars } from "@vanilla-extract/dynamic";
import { type ReactNode, useCallback, useState } from "react";

import * as s from "./scenes.css.ts";

export interface SceneProps {
  align: "left" | "center" | "right";
  /** 홀로그램 패널처럼 살짝 기운 각도 */
  tilt?: { x: number; y: number };
  id?: string;
  children: ReactNode;
}

/** 한 화면 높이의 장면. 화면에 들어오면 패널이 떠오른다(움직임 줄이기면 바로 보임). */
export function Scene({ align, tilt = { x: 0, y: 0 }, id, children }: SceneProps) {
  const [shown, setShown] = useState(false);
  // React 19: ref 콜백이 정리 함수를 돌려주면, 요소가 사라질 때 그 함수를 불러 준다.
  const reveal = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setShown(true);
        io.disconnect();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className={`${s.scene} ${s.align[align]}`} id={id} data-scene="">
      <div
        ref={reveal}
        className={`${s.panel} ${s.holo}`}
        data-shown={shown}
        style={assignInlineVars({ [s.tiltX]: `${tilt.x}deg`, [s.tiltY]: `${tilt.y}deg` })}
      >
        {children}
      </div>
    </div>
  );
}

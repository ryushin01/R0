// [파일 설명] 첫 화면 아래로 이어지는 한 화면 높이의 장면. 화면에 들어오면 홀로그램 패널이 떠오릅니다.
// assignInlineVars: vanilla-extract의 CSS 변수에 실행 중 값(기울기 각도)을 넣는 도우미
import { assignInlineVars } from "@vanilla-extract/dynamic";
// useCallback: 함수를 다시 그릴 때마다 새로 만들지 않고 같은 함수를 돌려줍니다. ref 콜백이 바뀌면 React가 정리·연결을 다시 하므로 고정합니다.
import { type ReactNode, useCallback, useState } from "react";

import * as s from "./scenes.css.ts";

export interface SceneProps {
  align: "left" | "center" | "right";
  // 홀로그램 패널처럼 살짝 기운 각도(도). 없으면 기울이지 않습니다.
  tilt?: { x: number; y: number };
  // 장면의 id(주소 #으로 바로 갈 수 있게)
  id?: string;
  children: ReactNode;
}

// 객체 기본값({ x: 0, y: 0 })도 구조 분해에서 줄 수 있습니다.
export function Scene({ align, tilt = { x: 0, y: 0 }, id, children }: SceneProps) {
  const [shown, setShown] = useState(false);
  // React 19부터 ref 콜백은 정리 함수를 돌려줄 수 있습니다. 요소가 생길 때 감시를 시작하고, 사라질 때 돌려준 함수로 감시를 멈춥니다(useRef + useEffect 짝이 필요 없음).
  const reveal = useCallback((el: HTMLDivElement | null) => {
    // 요소가 사라질 때 예전 방식처럼 null로 한 번 더 불릴 수 있어 걸러 냅니다.
    if (!el) return;
    // IntersectionObserver가 없는 오래된 환경(일부 테스트 환경 포함)에서는 바로 보입니다.
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    // IntersectionObserver: 요소가 화면(뷰포트)에 얼마나 보이는지 브라우저가 알려 주는 감시자. 스크롤 이벤트를 직접 듣는 것보다 가볍습니다.
    const io = new IntersectionObserver(
      // 감시 대상이 하나라 배열의 첫 항목만 꺼냅니다.
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        // 한 번 보였으면 더 감시할 필요가 없어 바로 멈춥니다.
        setShown(true);
        io.disconnect();
      },
      // 패널의 25%가 보이면 "들어왔다"로 칩니다.
      { threshold: 0.25 },
    );
    io.observe(el);
    // 요소가 사라지면 React가 이 함수를 불러 감시를 멈춥니다(메모리 누수 방지).
    return () => io.disconnect();
    // 의존성이 없으므로([]) 처음 만든 함수를 계속 씁니다(setShown은 늘 같은 함수).
  }, []);
  return (
    // data-scene: "다음 장면" 버튼이 장면을 찾을 때 쓰는 표시
    <div className={`${s.scene} ${s.align[align]}`} id={id} data-scene="">
      <div
        // 위 reveal 함수가 이 div가 생길 때·사라질 때 불립니다.
        ref={reveal}
        className={`${s.panel} ${s.holo}`}
        // CSS가 [data-shown="true"]일 때 패널을 떠오르게 합니다(동작 줄이기면 바로 보임).
        data-shown={shown}
        // 장면마다 다른 기울기를 CSS 변수로 넘깁니다.
        style={assignInlineVars({ [s.tiltX]: `${tilt.x}deg`, [s.tiltY]: `${tilt.y}deg` })}
      >
        {children}
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";

import * as s from "./starfield.css.ts";

export interface StarfieldProps {
  /** 행성 지평선(아래쪽 둥근 그림자)을 그릴지 */
  horizon?: boolean;
  /** 별 개수(화면 넓이 100만 px²당) */
  density?: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  base: number;
  speed: number;
  phase: number;
}

/**
 * 반짝이는 별 배경(canvas). 움직임 줄이기 설정이면 한 번만 그린다.
 * 그림 파일 없이 코드로 그리므로 오프라인에서도 같다.
 */
export function Starfield({ horizon = true, density = 260 }: StarfieldProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // 그림은 React가 아니라 canvas에 직접 그리므로 effect에서 시작하고 정리합니다.
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    // "동작 줄이기"면 반짝임 없이 한 번만 그립니다.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stars: Star[] = [];
    let frame = 0;
    // 고정 씨앗의 난수(파크-밀러 방식). 새로 고침해도 별 배치가 같아 시각 회귀 시험이 흔들리지 않습니다.
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };

    function resize() {
      if (!canvas || !ctx) return;
      // 고해상도 화면은 픽셀 비율만큼 크게 그려 선명하게 하되, 2배까지만(그리는 비용 제한)
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { innerWidth: w, innerHeight: h } = window;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      // 좌표는 CSS 픽셀로 쓰고 실제로는 dpr배로 그려지게 변환을 정합니다.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 화면 넓이에 비례해 별 수를 정합니다(크기가 바뀌어도 밀도는 같음).
      const count = Math.round(((w * h) / 1_000_000) * density);
      // 크기가 바뀌어도 같은 별 배치가 나오게 씨앗을 처음으로 되돌립니다.
      seed = 7;
      stars = Array.from({ length: count }, () => ({
        x: rand() * w,
        y: rand() * h,
        // 대부분(92%)은 작은 별, 나머지는 조금 큰 별
        r: rand() < 0.92 ? 0.3 + rand() * 0.7 : 1 + rand() * 0.6,
        base: 0.25 + rand() * 0.75,
        speed: 0.4 + rand() * 1.6,
        phase: rand() * Math.PI * 2,
      }));
    }

    function draw(t: number) {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const star of stars) {
        // 별마다 다른 속도·위상의 사인파로 밝기가 천천히 오르내립니다.
        const twinkle = reduce ? 1 : 0.65 + 0.35 * Math.sin(star.phase + (t / 1000) * star.speed);
        ctx.globalAlpha = star.base * twinkle;
        ctx.fillStyle = star.r > 1 ? "#effdff" : "#c6f5ff";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // 다음 화면 갱신 때 다시 그립니다(약 60fps, 탭이 숨으면 브라우저가 멈춤).
      if (!reduce) frame = requestAnimationFrame(draw);
    }

    resize();
    draw(0);
    const onResize = () => {
      resize();
      if (reduce) draw(0);
    };
    window.addEventListener("resize", onResize);
    // 정리: 애니메이션을 멈추고 크기 변경 감시를 뗍니다.
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, [density]);

  return (
    // 배경은 꾸밈이라 스크린리더에서 숨깁니다.
    <div className={s.root} aria-hidden="true">
      <canvas ref={ref} className={s.canvas} />
      {horizon ? <div className={s.planet} /> : null}
      <div className={s.scanlines} />
    </div>
  );
}

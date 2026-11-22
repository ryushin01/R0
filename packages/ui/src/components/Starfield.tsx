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
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stars: Star[] = [];
    let frame = 0;
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { innerWidth: w, innerHeight: h } = window;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(((w * h) / 1_000_000) * density);
      seed = 7;
      stars = Array.from({ length: count }, () => ({
        x: rand() * w,
        y: rand() * h,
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
        const twinkle = reduce ? 1 : 0.65 + 0.35 * Math.sin(star.phase + (t / 1000) * star.speed);
        ctx.globalAlpha = star.base * twinkle;
        ctx.fillStyle = star.r > 1 ? "#effdff" : "#c6f5ff";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduce) frame = requestAnimationFrame(draw);
    }

    resize();
    draw(0);
    const onResize = () => {
      resize();
      if (reduce) draw(0);
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, [density]);

  return (
    <div className={s.root} aria-hidden="true">
      <canvas ref={ref} className={s.canvas} />
      {horizon ? <div className={s.planet} /> : null}
      <div className={s.scanlines} />
    </div>
  );
}

/**
 * CRT 화면처럼 빨강·파랑 채널을 좌우로 1px 남짓 밀고 빛을 번지게 하는 SVG 필터.
 * 앱 맨 위에 한 번만 둔다. 장식이므로 접근성 트리에서 숨긴다.
 */
export function CrtFilters() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <filter
          id="r0-crt-title"
          x="-20%"
          y="-100%"
          width="140%"
          height="300%"
          colorInterpolationFilters="sRGB"
        >
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="red"
          />
          <feOffset in="red" dx="-1.2" result="redShift" />
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="green"
          />
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="blue"
          />
          <feOffset in="blue" dx="1.2" result="blueShift" />
          <feComposite in="redShift" in2="green" operator="arithmetic" k2="1" k3="1" result="rg" />
          <feComposite in="rg" in2="blueShift" operator="arithmetic" k2="1" k3="1" result="rgb" />
          <feGaussianBlur in="rgb" stdDeviation="2.4" result="blur" />
          <feComponentTransfer in="blur" result="glow">
            <feFuncA type="linear" slope="0.7" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="rgb" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}

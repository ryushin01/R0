/**
 * CRT 화면처럼 빨강·파랑 채널을 좌우로 1px 남짓 밀고 빛을 번지게 하는 SVG 필터.
 * 앱 맨 위에 한 번만 둔다. 장식이므로 접근성 트리에서 숨긴다.
 */
export function CrtFilters() {
  return (
    // 크기 0인 SVG에 필터 정의만 담아 둡니다. CSS의 filter: url(#r0-crt-title)이 이 정의를 가져다 씁니다.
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
          {/* 빨강 채널만 떼어 왼쪽으로 1.2px 밉니다. */}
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
          {/* 파랑 채널만 떼어 오른쪽으로 1.2px 밉니다(초록은 제자리). */}
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="blue"
          />
          <feOffset in="blue" dx="1.2" result="blueShift" />
          {/* 세 채널을 다시 더해(arithmetic k2·k3) 색이 살짝 어긋난 글자를 만듭니다. */}
          <feComposite in="redShift" in2="green" operator="arithmetic" k2="1" k3="1" result="rg" />
          <feComposite in="rg" in2="blueShift" operator="arithmetic" k2="1" k3="1" result="rgb" />
          {/* 흐리게 번진 빛을 만들어 70% 투명도로 원래 글자 밑에 깝니다. */}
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

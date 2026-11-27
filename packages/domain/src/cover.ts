/** YES24 표지 주소(https://image.yes24.com/goods/번호/L)에서 상품 페이지 주소를 만든다. 아니면 null. */
export function yes24ProductUrl(coverUrl: string | null | undefined): string | null {
  const match = /^https:\/\/image\.yes24\.com\/goods\/(\d+)\//.exec(coverUrl ?? "");
  return match ? `https://www.yes24.com/product/goods/${match[1]}` : null;
}

/** 분류(KDC 대분류)별 기본 색상(HSL 색상각). 생성 표지와 앱이 같은 값을 쓴다. */
export const KDC_HUE: Readonly<Record<string, number>> = {
  "000": 210,
  "100": 265,
  "200": 35,
  "300": 160,
  "400": 190,
  "500": 225,
  "600": 320,
  "700": 95,
  "800": 200,
  "900": 15,
};

/** 생성 표지의 무늬 종류 */
export const COVER_PATTERNS = ["stripes", "rings", "grid", "waves", "band", "dots"] as const;
export type CoverPattern = (typeof COVER_PATTERNS)[number];

export interface CoverDesign {
  /** 바탕 색상각: 분류 색에 분야(장르)마다 정해진 만큼 옮긴 값. 같은 분야면 같다 */
  hue: number;
  /** 무늬 색상각: 책마다 다르다 */
  accentHue: number;
  pattern: CoverPattern;
  /** 무늬 자리·촘촘함(0~3) */
  variant: number;
  /** 무늬 기울기(도) */
  angle: number;
}

/**
 * FNV-1a 32비트 해시(문자열의 UTF-16 코드 단위 기준). 앱(Dart)도 같은 방식으로 계산해 같은 표지를 그린다.
 * 곱셈은 2^24 + 403으로 나눠 해서 53비트 정수(웹의 Dart)에서도 같은 값이 나온다.
 */
export function coverHash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h = (h ^ text.charCodeAt(i)) >>> 0;
    h = (((h << 24) >>> 0) + h * 403) % 0x100000000;
  }
  return h;
}

/**
 * 표지 그림이 없거나 받지 못할 때 쓰는 생성 표지의 모양. 그림 파일 없이 분류·분야 색과
 * 책마다 다른 무늬(ISBN 등 `seed`의 해시)를 정해, 오프라인에서도 책이 서로 구별되게 한다.
 */
export function coverDesign(input: { seed: string; kdc: string; category?: string }): CoverDesign {
  const base = KDC_HUE[input.kdc] ?? 195;
  const shift = input.category ? (coverHash(input.category) % 41) - 20 : 0;
  const hue = (base + shift + 360) % 360;
  const h = coverHash(input.seed);
  // FNV-1a는 아래쪽 비트가 잘 섞이지 않으므로(곱셈은 위로만 번짐) 위쪽 비트에서 값을 고른다.
  return {
    hue,
    accentHue: (hue + 140 + ((h >>> 8) % 80)) % 360,
    pattern: COVER_PATTERNS[(h >>> 24) % COVER_PATTERNS.length] ?? "stripes",
    variant: (h >>> 20) % 4,
    angle: ((h >>> 16) % 8) * 22.5,
  };
}

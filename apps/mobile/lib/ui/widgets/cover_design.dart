/// 생성 표지의 모양. 웹(`packages/domain/src/cover.ts`의 `coverDesign`)과 같은 계산으로 같은 표지를 그린다.
library;

const kdcHue = {
  '000': 210,
  '100': 265,
  '200': 35,
  '300': 160,
  '400': 190,
  '500': 225,
  '600': 320,
  '700': 95,
  '800': 200,
  '900': 15,
};

enum CoverPattern { stripes, rings, grid, waves, band, dots }

class CoverDesign {
  const CoverDesign({
    required this.hue,
    required this.accentHue,
    required this.pattern,
    required this.variant,
    required this.angle,
  });

  /// 바탕 색상각(분류 색 + 분야마다 정해진 이동)
  final int hue;

  /// 무늬 색상각(책마다 다름)
  final int accentHue;
  final CoverPattern pattern;

  /// 무늬 자리·촘촘함(0~3)
  final int variant;

  /// 무늬 기울기(도)
  final double angle;
}

/// FNV-1a 32비트 해시(UTF-16 코드 단위). 곱셈을 2^24 + 403으로 나눠 웹(53비트 정수)에서도 같은 값이 나온다.
int coverHash(String text) {
  var h = 0x811c9dc5;
  for (final unit in text.codeUnits) {
    // Dart 정수는 64비트라 & 0xffffffff로 32비트만 남겨 웹(>>> 0)과 같은 값을 만듭니다.
    h = (h ^ unit) & 0xffffffff;
    h = (((h << 24) & 0xffffffff) + h * 403) % 0x100000000;
  }
  return h;
}

CoverDesign coverDesign({required String seed, required String kdc, String? category}) {
  final base = kdcHue[kdc] ?? 195;
  final shift = category == null || category.isEmpty ? 0 : (coverHash(category) % 41) - 20;
  final hue = (base + shift + 360) % 360;
  final h = coverHash(seed);
  return CoverDesign(
    hue: hue,
    accentHue: (hue + 140 + ((h >> 8) % 80)) % 360,
    // FNV-1a는 아래쪽 비트가 잘 섞이지 않으므로 위쪽 비트에서 값을 고른다(웹과 같음).
    pattern: CoverPattern.values[(h >> 24) % CoverPattern.values.length],
    variant: (h >> 20) % 4,
    angle: ((h >> 16) % 8) * 22.5,
  );
}

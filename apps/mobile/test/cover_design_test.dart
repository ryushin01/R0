import 'package:flutter_test/flutter_test.dart';
import 'package:r0/ui/widgets/cover_design.dart';

// packages/domain/src/cover.test.ts와 같은 기준 값: 웹과 앱이 같은 생성 표지를 그린다.
void main() {
  test('해시가 웹과 같다', () {
    expect(coverHash(''), 0x811c9dc5);
    expect(coverHash('a'), 0xe40c292c);
    expect(coverHash('9788936433598'), 4079541901);
    expect(coverHash('한국소설'), 2152135018);
  });

  test('표지 모양이 웹과 같다', () {
    final a = coverDesign(seed: '9788936433598', kdc: '800', category: '한국소설');
    expect([a.hue, a.accentHue, a.pattern, a.variant, a.angle], [180, 350, CoverPattern.waves, 2, 0.0]);
    final b = coverDesign(seed: '0190295400712', kdc: '600', category: '가요');
    expect([b.hue, b.accentHue, b.pattern, b.variant, b.angle], [326, 148, CoverPattern.waves, 2, 0.0]);
  });
}

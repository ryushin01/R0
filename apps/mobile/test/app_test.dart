import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:r0/app/config.dart';
import 'package:r0/data/demo_library_api.dart';
import 'package:r0/main.dart';

const config = AppConfig(
  apiUrl: '',
  demo: true,
  searchUrl: 'https://example.com/',
  adminUrl: 'https://example.com/',
  firebase: null,
);

Future<void> pumpApp(WidgetTester tester, {String mode = 'demo'}) async {
  FlutterSecureStorage.setMockInitialValues({});
  // 움직임 줄이기를 켜 별 배경 애니메이션을 멈춘다(그 경로도 함께 검사).
  tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
  addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
  // 세로로 긴 휴대폰 화면(목록 아래쪽까지 그려지게)
  tester.view.physicalSize = const Size(1170, 4000);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final api = DemoLibraryApi.fromJson(File('assets/demo/seed.json').readAsStringSync(), mode: mode);
  await tester.runAsync(() => registerApp(api, config));
  await tester.pumpWidget(const R0App());
  await settle(tester);
}

/// 데모 API의 짧은 지연(타이머)까지 흘려보낸 뒤 화면이 멈출 때까지 그린다.
Future<void> settle(WidgetTester tester) async {
  for (var i = 0; i < 4; i++) {
    await tester.pump(const Duration(milliseconds: 200));
  }
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('데모: 안내 띠와 "이용자로 둘러보기"로 들어가 피드를 본다', (tester) async {
    await pumpApp(tester);
    expect(find.textContaining('공개 데모입니다'), findsOneWidget);
    await tester.tap(find.bySemanticsLabel('이용자로 둘러보기'));
    await settle(tester);
    expect(find.text('피드'), findsWidgets);
    expect(find.textContaining('12월 정기 휴관 안내'), findsOneWidget);
  });

  testWidgets('서버에 닿지 않아 대신할 때는 오프라인 안내를 보인다', (tester) async {
    await pumpApp(tester, mode: 'fallback');
    expect(find.textContaining('오프라인 데이터로 표시 중'), findsOneWidget);
  });

  testWidgets('하단 메뉴로 내 서재를 열면 빌린 책과 예약이 보인다', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.bySemanticsLabel('이용자로 둘러보기'));
    await settle(tester);
    await tester.tap(find.text('내 서재'));
    await settle(tester);
    expect(find.textContaining('빌린 책 3/5'), findsOneWidget);
    expect(find.textContaining('도착했습니다'), findsOneWidget);
  });

  testWidgets('검색 탭: 초성으로 찾는다', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.bySemanticsLabel('이용자로 둘러보기'));
    await settle(tester);
    await tester.tap(find.text('검색').last);
    await settle(tester);
    await tester.enterText(find.widgetWithText(TextField, '장서 검색'), 'ㅊㅅㅈㅇㅈ');
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await settle(tester);
    expect(find.textContaining('검색 결과 1권'), findsOneWidget);
    expect(find.text('채식주의자'), findsWidgets);
  });

  testWidgets('접근성: 조작 크기와 글자 대비 기준을 지킨다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpApp(tester);
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    await expectLater(tester, meetsGuideline(textContrastGuideline));
    handle.dispose();
  });
}

// 당겨서 새로 고침: 당김·버튼 대안이 데이터를 다시 불러오는지, 스크린리더 알림이 나오는지 검사한다.
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:r0/data/demo_library_api.dart';
import 'package:r0/data/library_api.dart';
import 'package:r0/data/models.dart';
import 'package:r0/main.dart';

import 'app_test.dart' show config, settle;

/// 데모 API를 그대로 부르면서 화면별 불러오기 횟수를 세고, 필요하면 실패시킨다.
class CountingApi implements LibraryApi {
  CountingApi(this._inner);

  final DemoLibraryApi _inner;
  final calls = <String, int>{};
  // true면 피드 불러오기가 실패한다(오프라인 흉내).
  bool failFeed = false;

  T _count<T>(String name, T value) {
    calls[name] = (calls[name] ?? 0) + 1;
    return value;
  }

  @override
  String get mode => _inner.mode;
  @override
  set token(String? value) => _inner.token = value;
  @override
  Stream<ChatMessage> get incoming => _inner.incoming;

  @override
  Future<List<FeedItem>> feed() =>
      _count('feed', failFeed ? Future.error(ApiException('소식을 불러오지 못했습니다.')) : _inner.feed());
  @override
  Future<SearchPage> search(SearchQuery query) => _count('search', _inner.search(query));
  @override
  Future<BookDetail> book(String id) => _count('book', _inner.book(id));
  @override
  Future<List<Loan>> myLoans() => _count('myLoans', _inner.myLoans());
  @override
  Future<List<ChatMessage>> messages() => _count('messages', _inner.messages());

  @override
  Future<List<BookSummary>> related(String id) => _inner.related(id);
  @override
  Future<Session> loginDemo() => _inner.loginDemo();
  @override
  Future<Session> exchangeCode({required String code, required String verifier, required String redirectUri}) =>
      _inner.exchangeCode(code: code, verifier: verifier, redirectUri: redirectUri);
  @override
  Future<Patron> me() => _inner.me();
  @override
  Future<Loan> renew(String loanId) => _inner.renew(loanId);
  @override
  Future<List<Reservation>> myReservations() => _inner.myReservations();
  @override
  Future<Reservation> reserve(String bookId) => _inner.reserve(bookId);
  @override
  Future<Reservation> cancelReservation(String id) => _inner.cancelReservation(id);
  @override
  Future<ChatMessage> send(String body, {String? imageUrl}) => _inner.send(body, imageUrl: imageUrl);
  @override
  Future<void> markRead() => _inner.markRead();
  @override
  Future<String> uploadImage(Uint8List bytes, String filename) => _inner.uploadImage(bytes, filename);
  @override
  Future<void> registerDevice(String token, String platform) => _inner.registerDevice(token, platform);

  @override
  Future<void> unregisterDevice(String token) => _inner.unregisterDevice(token);
}

/// 데모 앱을 띄우고 "이용자로 둘러보기"로 들어간다(첫 화면은 피드).
Future<CountingApi> enter(WidgetTester tester) async {
  FlutterSecureStorage.setMockInitialValues({});
  tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
  addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
  // 세로로 긴 화면: 목록이 화면을 채우지 못해도(짧아도) 당겨져야 한다.
  tester.view.physicalSize = const Size(1170, 4000);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final api = CountingApi(DemoLibraryApi.fromJson(File('assets/demo/seed.json').readAsStringSync()));
  await tester.runAsync(() => registerApp(api, config));
  await tester.pumpWidget(const R0App());
  await settle(tester);
  await tester.tap(find.bySemanticsLabel('이용자로 둘러보기'));
  await settle(tester);
  return api;
}

/// 맨 위에서 아래로 당긴다.
Future<void> pullDown(WidgetTester tester, Finder scrollable) async {
  // 화면 높이의 1/4 넘게 당겨야 새로 고침이 시작된다.
  await tester.drag(scrollable, const Offset(0, 500));
  await settle(tester);
}

List<String> announced(WidgetTester tester) => tester.takeAnnouncements().map((a) => a.message).toList();

void main() {
  testWidgets('피드: 아래로 당기면 소식을 다시 불러오고 시작·끝을 알린다', (tester) async {
    final api = await enter(tester);
    expect(api.calls['feed'], 1);
    tester.takeAnnouncements();
    await pullDown(tester, find.byType(ListView).first);
    expect(api.calls['feed'], 2);
    expect(announced(tester), ['새로 고치는 중', '새로 고쳤습니다']);
    expect(find.textContaining('12월 정기 휴관 안내'), findsOneWidget);
  });

  testWidgets('피드: "새로 고침" 버튼(당김의 대안)으로도 다시 불러온다', (tester) async {
    final api = await enter(tester);
    tester.takeAnnouncements();
    await tester.tap(find.byTooltip('새로 고침').hitTestable());
    // 버튼을 눌러도 당겼을 때와 같은 진행 표시가 보인다.
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 200));
    expect(find.byType(RefreshProgressIndicator), findsOneWidget);
    await settle(tester);
    expect(api.calls['feed'], 2);
    expect(announced(tester), ['새로 고치는 중', '새로 고쳤습니다']);
    expect(find.byType(RefreshProgressIndicator), findsNothing);
  });

  testWidgets('피드: 다시 불러오지 못하면(오프라인) 오류 문구를 알리고 기존 소식은 남는다', (tester) async {
    final api = await enter(tester);
    tester.takeAnnouncements();
    api.failFeed = true;
    await tester.tap(find.byTooltip('새로 고침').hitTestable());
    await settle(tester);
    expect(announced(tester), ['새로 고치는 중', '소식을 불러오지 못했습니다.']);
    expect(find.text('소식을 불러오지 못했습니다.'), findsOneWidget);
    expect(find.textContaining('12월 정기 휴관 안내'), findsOneWidget);
  });

  testWidgets('내 서재: 당김과 버튼 모두 빌린 책을 다시 불러온다', (tester) async {
    final api = await enter(tester);
    await tester.tap(find.text('내 서재'));
    await settle(tester);
    final before = api.calls['myLoans']!;
    await pullDown(tester, find.byType(ListView).hitTestable().first);
    expect(api.calls['myLoans'], before + 1);
    await tester.tap(find.byTooltip('새로 고침').hitTestable());
    await settle(tester);
    expect(api.calls['myLoans'], before + 2);
    expect(find.textContaining('빌린 책 3/5'), findsOneWidget);
  });

  testWidgets('검색: 당김과 버튼 모두 지금 조건으로 첫 쪽부터 다시 찾는다', (tester) async {
    final api = await enter(tester);
    await tester.tap(find.text('검색').last);
    await settle(tester);
    await tester.enterText(find.widgetWithText(TextField, '장서 검색'), 'ㅊㅅㅈㅇㅈ');
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await settle(tester);
    final before = api.calls['search']!;
    await pullDown(tester, find.byType(CustomScrollView));
    expect(api.calls['search'], before + 1);
    await tester.tap(find.byTooltip('새로 고침').hitTestable());
    await settle(tester);
    expect(api.calls['search'], before + 2);
    // 검색어는 그대로 남는다.
    expect(find.textContaining('검색 결과 1권'), findsOneWidget);
  });

  testWidgets('대화: 짧은 대화도 당겨지고, 버튼으로도 다시 불러온다', (tester) async {
    final api = await enter(tester);
    await tester.tap(find.text('대화'));
    await settle(tester);
    final before = api.calls['messages']!;
    await pullDown(tester, find.bySemanticsLabel('대화 내용'));
    expect(api.calls['messages'], before + 1);
    await tester.tap(find.byTooltip('새로 고침').hitTestable());
    await settle(tester);
    expect(api.calls['messages'], before + 2);
  });

  testWidgets('책 상세: 당김과 앱바 버튼 모두 책 정보를 다시 불러온다', (tester) async {
    final api = await enter(tester);
    await tester.tap(find.text('검색').last);
    await settle(tester);
    await tester.enterText(find.widgetWithText(TextField, '장서 검색'), 'ㅊㅅㅈㅇㅈ');
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await settle(tester);
    await tester.tap(find.text('채식주의자').hitTestable().first);
    await settle(tester);
    expect(api.calls['book'], 1);
    tester.takeAnnouncements();
    await pullDown(tester, find.byType(ListView).hitTestable().first);
    expect(api.calls['book'], 2);
    expect(announced(tester), ['새로 고치는 중', '새로 고쳤습니다']);
    await tester.tap(find.byTooltip('새로 고침').hitTestable());
    await settle(tester);
    expect(api.calls['book'], 3);
    // 다시 불러오는 동안에도 책 내용은 그대로 보인다.
    expect(find.text('채식주의자'), findsWidgets);
  });

  testWidgets('접근성: 새로 고침 버튼이 있는 화면도 조작 크기·이름·대비 기준을 지킨다', (tester) async {
    final handle = tester.ensureSemantics();
    await enter(tester);
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    await expectLater(tester, meetsGuideline(textContrastGuideline));
    handle.dispose();
  });
}

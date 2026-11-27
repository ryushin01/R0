import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:r0/data/demo_library_api.dart';
import 'package:r0/data/library_api.dart';
import 'package:r0/data/models.dart';
import 'package:r0/services/auth_service.dart';
import 'package:r0/ui/format.dart';

void main() {
  final raw = File('assets/demo/seed.json').readAsStringSync();
  DemoLibraryApi demo() => DemoLibraryApi.fromJson(raw);

  group('데모 검색', () {
    test('제목·초성·띄어쓰기 없는 검색어로 찾는다', () async {
      final api = demo();
      expect((await api.search(const SearchQuery(q: '채식주의자'))).items.first.title, '채식주의자');
      expect((await api.search(const SearchQuery(q: 'ㅊㅅㅈㅇㅈ'))).items.map((b) => b.title), contains('채식주의자'));
      expect((await api.search(const SearchQuery(q: '소년이온다'))).items.first.title, '소년이 온다');
    });

    test('분류·연도·대출 가능 필터를 함께 건다', () async {
      final page = await demo().search(const SearchQuery(kdc: {'800'}, yearFrom: 2010, yearTo: 2019, available: true));
      expect(page.items, isNotEmpty);
      for (final b in page.items) {
        expect(b.kdc, '800');
        expect(b.pubYear, inInclusiveRange(2010, 2019));
        expect(b.availableCopies, greaterThan(0));
      }
    });
  });

  group('데모 분야(장르)', () {
    test('분야별 권수를 주고, 분야를 고르면 그 분야만 찾는다', () async {
      final api = demo();
      final all = await api.search(const SearchQuery());
      final names = all.categories.map((c) => c.name);
      expect(names, containsAll(['추리소설', '판타지소설', 'SF소설', '라이트노벨']));
      final mystery = all.categories.firstWhere((c) => c.name == '추리소설');
      final page = await api.search(const SearchQuery(category: '추리소설'));
      expect(page.total, mystery.count);
      expect(page.items.every((b) => b.category == '추리소설'), isTrue);
    });

    test('마크툽의 Red Moon : To You My Light 음반을 찾는다', () async {
      final page = await demo().search(const SearchQuery(q: 'To You My Light'));
      expect(page.items.map((b) => b.author), contains('마크툽'));
    });
  });

  group('데모 대출·예약 규칙', () {
    test('시드 날짜를 오늘 기준으로 옮기고, 이미 연장한 책은 다시 연장할 수 없다', () async {
      final api = demo();
      final active = (await api.myLoans()).where((l) => l.active).toList();
      expect(active, hasLength(3));
      expect(active.every((l) => l.dueAt.isAfter(DateTime.now().subtract(const Duration(days: 30)))), isTrue);
      final renewed = active.firstWhere((l) => l.renewCount == 1);
      expect(() => api.renew(renewed.id), throwsA(isA<ApiException>()));
      final fresh = active.firstWhere((l) => l.renewBlockReason == null);
      final after = await api.renew(fresh.id);
      expect(after.dueAt.difference(fresh.dueAt).inDays, 7);
    });

    test('서가에 있는 책은 예약 대신 빌리라고 안내한다', () async {
      final api = demo();
      final available = (await api.search(const SearchQuery(available: true))).items.first;
      expect(
        () => api.reserve(available.id),
        throwsA(isA<ApiException>().having((e) => e.message, 'message', contains('바로 빌리세요'))),
      );
    });
  });

  test('응답 형식이 틀리면 FormatException', () {
    expect(() => BookSummary.fromJson({'id': 1}), throwsFormatException);
  });

  test('PKCE 검증 값은 64자이고 챌린지는 43자 base64url', () {
    final p = AuthService.pkce();
    expect(p.verifier, hasLength(64));
    expect(p.challenge, matches(RegExp(r'^[A-Za-z0-9_-]{43}$')));
  });

  test('반납 예정일 표시', () {
    final now = DateTime.utc(2026, 11, 22, 3);
    expect(dueLabel(DateTime.utc(2026, 11, 24, 14, 59), now), 'D-2');
    expect(dueLabel(DateTime.utc(2026, 11, 22, 14, 59), now), 'D-DAY');
    expect(dueLabel(DateTime.utc(2026, 11, 19, 14, 59), now), '3일 연체');
  });
}

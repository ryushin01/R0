import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:r0/controllers/search_controller.dart';
import 'package:r0/data/library_api.dart';
import 'package:r0/data/models.dart';

/// 검색 응답을 테스트가 정한 순서로 돌려주는 가짜 API(검색만 쓴다)
class _SlowApi implements LibraryApi {
  final pending = <String, Completer<SearchPage>>{};

  @override
  String get mode => 'demo';

  @override
  Future<SearchPage> search(SearchQuery query) => (pending[query.q] = Completer<SearchPage>()).future;

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

SearchPage _page(int total) => SearchPage(items: const [], total: total, page: 1);

void main() {
  test('늦게 도착한 이전 검색 결과가 최신 결과를 덮어쓰지 않는다', () async {
    final api = _SlowApi();
    final c = BookSearchController(api);
    final first = c.run(const SearchQuery(q: '한강'));
    final second = c.run(const SearchQuery(q: '김영하'));
    api.pending['김영하']!.complete(_page(2));
    await second;
    api.pending['한강']!.complete(_page(9));
    await first;
    expect(c.total.value, 2);
    expect(c.loading.value, isFalse);
  });
}

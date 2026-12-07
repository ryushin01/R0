// [파일 설명] 검색 화면 상태(조건·결과·분야 목록)와 검색·다음 쪽 불러오기(GetX 컨트롤러)
import 'package:get/get.dart';

import '../data/library_api.dart';
import '../data/models.dart';

/// 검색: 검색어·분야(장르)·분류·연도·대출 가능·정렬
class BookSearchController extends GetxController {
  BookSearchController(this.api);

  final LibraryApi api;
  // 조건 객체를 통째로 관찰 값으로 둡니다. 조건은 불변 객체라 바꿀 때 copyWith로 새로 만듭니다.
  final query = const SearchQuery().obs;
  final items = <BookSummary>[].obs;
  final total = 0.obs;

  /// 지금 조건에서 고를 수 있는 분야(장르)와 권수
  final categories = <CategoryCount>[].obs;
  final loading = false.obs;
  final error = RxnString();

  @override
  void onInit() {
    super.onInit();
    run();
  }

  /// 마지막으로 보낸 검색의 번호. 늦게 도착한 이전 응답을 버리는 데 쓴다.
  int _latest = 0;

  Future<void> run([SearchQuery? next]) async {
    if (next != null) query.value = next;
    // 이번 검색의 번호표. 응답이 왔을 때 번호가 최신이 아니면 버려, 늦게 온 이전 결과가 덮어쓰지 않게 합니다.
    final ticket = ++_latest;
    final sent = query.value;
    loading.value = true;
    error.value = null;
    try {
      final page = await api.search(sent);
      if (ticket != _latest) return;
      // 첫 쪽이면 목록을 바꾸고, 다음 쪽이면 뒤에 붙입니다.
      if (sent.page == 1) {
        items.assignAll(page.items);
      } else {
        items.addAll(page.items);
      }
      total.value = page.total;
      categories.assignAll(page.categories);
    } catch (e) {
      if (ticket == _latest) error.value = errorText(e, '검색하지 못했습니다.');
    } finally {
      if (ticket == _latest) loading.value = false;
    }
  }

  bool get hasMore => items.length < total.value;

  /// 다음 쪽. 받는 중에 또 부르면(스크롤 끝에서 여러 번) 같은 쪽을 두 번 붙이지 않게 건너뛴다.
  Future<void> more() async {
    if (loading.value) return;
    await run(query.value.copyWith(page: query.value.page + 1));
  }

  void setCategory(String category) => run(query.value.copyWith(category: category, page: 1));

  void toggleKdc(String code) {
    final set = {...query.value.kdc};
    // 고른 분류면 빼고, 아니면 더합니다(Set이라 중복 없음).
    set.contains(code) ? set.remove(code) : set.add(code);
    run(query.value.copyWith(kdc: set, page: 1));
  }
}

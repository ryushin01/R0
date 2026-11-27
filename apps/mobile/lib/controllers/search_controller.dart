import 'package:get/get.dart';

import '../data/library_api.dart';
import '../data/models.dart';

/// 검색: 검색어·분야(장르)·분류·연도·대출 가능·정렬
class BookSearchController extends GetxController {
  BookSearchController(this.api);

  final LibraryApi api;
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

  Future<void> run([SearchQuery? next]) async {
    if (next != null) query.value = next;
    loading.value = true;
    error.value = null;
    try {
      final page = await api.search(query.value);
      if (query.value.page == 1) {
        items.assignAll(page.items);
      } else {
        items.addAll(page.items);
      }
      total.value = page.total;
      categories.assignAll(page.categories);
    } catch (e) {
      error.value = e is ApiException ? e.message : '검색하지 못했습니다.';
    } finally {
      loading.value = false;
    }
  }

  bool get hasMore => items.length < total.value;

  Future<void> more() => run(query.value.copyWith(page: query.value.page + 1));

  void setCategory(String category) => run(query.value.copyWith(category: category, page: 1));

  void toggleKdc(String code) {
    final set = {...query.value.kdc};
    set.contains(code) ? set.remove(code) : set.add(code);
    run(query.value.copyWith(kdc: set, page: 1));
  }
}

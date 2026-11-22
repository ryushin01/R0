import 'package:get/get.dart';

import '../data/library_api.dart';
import '../data/models.dart';

/// 피드: 공지·행사·신착
class FeedController extends GetxController {
  FeedController(this.api);

  final LibraryApi api;
  final items = <FeedItem>[].obs;
  final loading = true.obs;
  final error = RxnString();

  @override
  void onInit() {
    super.onInit();
    load();
  }

  Future<void> load() async {
    loading.value = true;
    error.value = null;
    try {
      items.assignAll(await api.feed());
    } catch (e) {
      error.value = e is ApiException ? e.message : '소식을 불러오지 못했습니다.';
    } finally {
      loading.value = false;
    }
  }
}

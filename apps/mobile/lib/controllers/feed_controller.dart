// [파일 설명] 피드(공지·행사·신착) 화면의 상태와 불러오기(GetX 컨트롤러)
import 'package:get/get.dart';

import '../data/library_api.dart';
import '../data/models.dart';

/// 피드: 공지·행사·신착
class FeedController extends GetxController {
  FeedController(this.api);

  final LibraryApi api;
  // .obs: GetX의 관찰 가능한 값. 값이 바뀌면 Obx로 감싼 위젯이 다시 그려집니다.
  final items = <FeedItem>[].obs;
  final loading = true.obs;
  // RxnString: null이 될 수 있는 관찰 가능한 글자(오류 문구, 없으면 null)
  final error = RxnString();

  @override
  // 컨트롤러가 처음 만들어질 때 한 번 불리는 GetX 생명주기 함수
  void onInit() {
    super.onInit();
    load();
  }

  Future<void> load() async {
    loading.value = true;
    error.value = null;
    try {
      // assignAll: 목록 전체를 한 번에 바꿔 다시 그리기를 한 번만 일으킵니다.
      items.assignAll(await api.feed());
    } catch (e) {
      error.value = errorText(e, '소식을 불러오지 못했습니다.');
    } finally {
      // 성공·실패와 관계없이 로딩 표시를 끕니다.
      loading.value = false;
    }
  }
}

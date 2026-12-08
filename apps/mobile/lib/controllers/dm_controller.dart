// [파일 설명] 사서와의 1:1 대화 상태(GetX 컨트롤러)
import 'dart:async';
import 'dart:typed_data';

import 'package:get/get.dart';

import '../data/library_api.dart';
import '../data/models.dart';

/// 사서와의 1:1 대화. 새 메시지는 실시간(서버 WebSocket, 데모는 자동 응답)으로 붙는다.
class DmController extends GetxController {
  DmController(this.api);

  final LibraryApi api;
  final messages = <ChatMessage>[].obs;
  final sending = false.obs;
  final error = RxnString();
  // 실시간 메시지 구독. 화면을 떠날 때 끊으려고 들고 있습니다.
  StreamSubscription<ChatMessage>? _sub;

  @override
  void onInit() {
    super.onInit();
    _sub = api.incoming.listen((m) {
      // 내가 보낸 글이 실시간으로 다시 와도 두 번 붙지 않게 id로 확인합니다.
      if (!messages.any((x) => x.id == m.id)) messages.add(m);
      // 사서가 보낸 글이면 바로 읽음으로 표시합니다.
      if (!m.mine) api.markRead();
    });
    load();
  }

  @override
  void onClose() {
    // 구독을 끊지 않으면 컨트롤러가 사라진 뒤에도 메시지를 받아 메모리가 샙니다.
    _sub?.cancel();
    super.onClose();
  }

  Future<void> load() async {
    try {
      messages.assignAll(await api.messages());
      await api.markRead();
    } catch (e) {
      error.value = errorText(e, '대화를 불러오지 못했습니다.');
    }
  }

  Future<bool> send(String body, {Uint8List? image, String? filename}) async {
    sending.value = true;
    error.value = null;
    try {
      String? url;
      // 사진이 있으면 먼저 올려 주소를 받고, 그 주소로 메시지를 보냅니다.
      if (image != null) url = await api.uploadImage(image, filename ?? 'photo.jpg');
      final m = await api.send(body, imageUrl: url);
      if (!messages.any((x) => x.id == m.id)) messages.add(m);
      return true;
    } on ApiException catch (e) {
      error.value = e.message;
      return false;
    } finally {
      sending.value = false;
    }
  }
}

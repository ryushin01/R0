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
  StreamSubscription<ChatMessage>? _sub;

  @override
  void onInit() {
    super.onInit();
    _sub = api.incoming.listen((m) {
      if (!messages.any((x) => x.id == m.id)) messages.add(m);
      if (!m.mine) api.markRead();
    });
    load();
  }

  @override
  void onClose() {
    _sub?.cancel();
    super.onClose();
  }

  Future<void> load() async {
    try {
      messages.assignAll(await api.messages());
      await api.markRead();
    } catch (e) {
      error.value = e is ApiException ? e.message : '대화를 불러오지 못했습니다.';
    }
  }

  Future<bool> send(String body, {Uint8List? image, String? filename}) async {
    sending.value = true;
    error.value = null;
    try {
      String? url;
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

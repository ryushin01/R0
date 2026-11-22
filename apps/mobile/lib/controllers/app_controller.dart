import 'package:get/get.dart';

import '../app/config.dart';
import '../data/library_api.dart';
import '../data/models.dart';
import '../services/auth_service.dart';
import '../services/push_service.dart';

/// 앱 전체 상태: API, 로그인, 푸시
class AppController extends GetxController {
  AppController({required this.api, required this.config, required this.auth, required this.push});

  final LibraryApi api;
  final AppConfig config;
  final AuthService auth;
  final PushService push;
  final session = Rxn<Session>();
  final busy = false.obs;
  final error = RxnString();

  bool get isDemo => api.mode != 'server';

  String? get modeNotice => switch (api.mode) {
    'demo' => '공개 데모입니다. 앱에 든 가상 데이터로 동작하고, 바꾼 내용은 앱을 다시 열면 처음으로 돌아갑니다.',
    'fallback' => '서버에 닿지 않아 앱에 저장된 오프라인 데이터로 표시 중입니다.',
    _ => null,
  };

  Future<void> restore() async {
    session.value = await auth.restore();
  }

  Future<void> _run(Future<Session> Function() login) async {
    busy.value = true;
    error.value = null;
    try {
      session.value = await login();
      await push.init(api);
    } on ApiException catch (e) {
      error.value = e.message;
    } catch (_) {
      error.value = '로그인을 마치지 못했습니다. 다시 시도해 주세요.';
    } finally {
      busy.value = false;
    }
  }

  Future<void> loginDemo() => _run(auth.loginDemo);
  Future<void> loginWithLibrary() => _run(auth.loginWithLibrary);

  Future<void> logout() async {
    await auth.logout();
    session.value = null;
  }
}

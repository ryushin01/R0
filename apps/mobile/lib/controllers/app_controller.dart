// [파일 설명] 앱 전체 상태(API·로그인·푸시)를 쥔 GetX 컨트롤러
import 'dart:async';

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
  // Rxn<Session>: null이 될 수 있는 관찰 가능한 세션(null이면 로그인 화면)
  final session = Rxn<Session>();
  final busy = false.obs;
  final error = RxnString();

  bool get isDemo => api.mode != 'server';

  // Dart 3 switch 식: 값에 따라 바로 결과를 돌려줍니다(_는 나머지 모두).
  String? get modeNotice => switch (api.mode) {
    'demo' => '공개 데모입니다. 앱에 든 가상 데이터로 동작하고, 바꾼 내용은 앱을 다시 열면 처음으로 돌아갑니다.',
    'fallback' => '서버에 닿지 않아 앱에 저장된 오프라인 데이터로 표시 중입니다.',
    _ => null,
  };

  Future<void> restore() async {
    // 기기에 저장된 로그인이 있으면 되살립니다.
    session.value = await auth.restore();
    // 만료 등으로 로그인이 없으면 남은 푸시 등록을 풉니다(앱 시작을 늦추지 않게 기다리지 않음).
    if (session.value == null) unawaited(push.release(api, signedIn: false));
  }

  // 로그인 방식(데모·도서관 로그인)만 달리하고, 진행 표시·오류 처리·푸시 준비는 함께 씁니다.
  Future<void> _run(Future<Session> Function() login) async {
    busy.value = true;
    error.value = null;
    try {
      session.value = await login();
      // 로그인한 뒤 푸시를 준비합니다(기기 토큰을 서버에 등록하려면 로그인이 필요).
      await push.init(api);
    } on ApiException catch (e) {
      // on ApiException: 서버가 보낸 업무 오류는 그 문구를, 그 밖의 오류는 일반 문구를 보입니다.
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
    // 로그인 토큰이 있는 동안 서버의 기기 등록을 지웁니다(실패해도 로그아웃은 계속).
    await push.release(api, signedIn: true);
    await auth.logout();
    session.value = null;
  }
}

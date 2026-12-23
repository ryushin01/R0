// [파일 설명] 앱 오류 수집(Firebase Crashlytics). Firebase 설정이 있는 안드로이드·iOS 배포 빌드에서만 켭니다.
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:flutter/foundation.dart';

import '../app/config.dart';
import 'firebase_service.dart';

/// 오류 하나를 보내는 함수. 테스트에서는 가짜를 넣는다.
typedef CrashRecorder = void Function(String error, StackTrace? stack);

/// 네이티브 Firebase를 쓸 수 있는 곳(웹 제외 안드로이드·iOS)
bool _mobile(bool web, TargetPlatform platform) =>
    !web && (platform == TargetPlatform.android || platform == TargetPlatform.iOS);

/// 수집을 켤지 정한다. 웹·데모(데모 빌드이거나 서버 주소 없음)·디버그에서는 끈다.
bool crashReportingEnabled(
  AppConfig config, {
  required bool web,
  required bool debug,
  required TargetPlatform platform,
}) => config.firebase != null && _mobile(web, platform) && !debug && !config.demo && config.apiUrl.isNotEmpty;

/// 오류 문구에 섞일 수 있는 식별 정보(주소의 쿼리·접속 토큰·이메일)를 지운다.
String redactError(String message) => message
    // WebSocket 주소는 ?token=…으로 로그인 토큰을 담으므로 쿼리를 통째로 지운다.
    .replaceAllMapped(
      RegExp(r'''([a-z][a-z0-9+.-]*://[^\s?#'"]*)[?#][^\s'"]*''', caseSensitive: false),
      (m) => '${m[1]}',
    )
    .replaceAll(RegExp(r'Bearer\s+[A-Za-z0-9._~+/=-]+'), 'Bearer (가림)')
    .replaceAll(RegExp(r'[^\s<>()@,;:"]+@[^\s<>()@,;:"]+\.[A-Za-z]{2,}'), '(이메일 가림)');

/// Flutter 프레임워크 오류와 잡히지 않은 비동기 오류를 보낸다. 이미 있던 처리기는 그대로 함께 부른다.
void installCrashHandlers(CrashRecorder record) {
  final previousFlutter = FlutterError.onError;
  FlutterError.onError = (details) {
    previousFlutter?.call(details);
    // silent: 프레임워크가 보고할 필요가 없다고 표시한 오류(예: 그림 불러오기 실패)
    if (!details.silent) record(redactError(details.exceptionAsString()), details.stack);
  };
  final previousPlatform = PlatformDispatcher.instance.onError;
  PlatformDispatcher.instance.onError = (error, stack) {
    record(redactError('$error'), stack);
    // 처리됨 여부는 이전 처리기를 따른다(없으면 false라 기본 출력이 남음).
    return previousPlatform?.call(error, stack) ?? false;
  };
}

/// 앱 시작 때 한 번 부른다. 설정이 없으면 아무것도 하지 않고, 실패해도 앱은 그대로 뜬다.
Future<void> startCrashReporting(AppConfig config) async {
  final firebase = config.firebase;
  if (firebase == null || !_mobile(kIsWeb, defaultTargetPlatform)) return;
  try {
    await ensureFirebase(firebase);
    final enabled = crashReportingEnabled(config, web: kIsWeb, debug: kDebugMode, platform: defaultTargetPlatform);
    final crashlytics = FirebaseCrashlytics.instance;
    // 켠 값은 기기에 남으므로 끌 때도 분명히 적는다. 이용자 식별자(setUserIdentifier)는 넣지 않는다.
    await crashlytics.setCrashlyticsCollectionEnabled(enabled);
    if (!enabled) return;
    installCrashHandlers((error, stack) => crashlytics.recordError(error, stack, fatal: true));
  } catch (e) {
    debugPrint('오류 수집을 준비하지 못했습니다: ${e.runtimeType}');
  }
}

// [파일 설명] Firebase 초기화. 푸시와 오류 수집(Crashlytics)이 함께 쓰므로 한 번만 합니다.
import 'package:firebase_core/firebase_core.dart';

import '../app/config.dart';

Future<void>? _starting;

/// google-services.json 없이 --dart-define으로 받은 값으로 시작한다. 실패하면 다음 호출에서 다시 시도한다.
Future<void> ensureFirebase(FirebaseConfig config) async {
  final starting = _starting ??= Firebase.initializeApp(
    options: FirebaseOptions(
      apiKey: config.apiKey,
      appId: config.appId,
      messagingSenderId: config.senderId,
      projectId: config.projectId,
    ),
  );
  try {
    await starting;
  } catch (_) {
    _starting = null;
    rethrow;
  }
}

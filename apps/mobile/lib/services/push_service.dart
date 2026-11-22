import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';

import '../app/config.dart';
import '../data/library_api.dart';

/// 푸시 알림(Firebase Cloud Messaging). 설정(--dart-define R0_FIREBASE_*)이 없으면 꺼진 채로 둔다.
class PushService {
  PushService(this.config);

  final FirebaseConfig? config;

  /// 화면에 보일 상태 문구
  String status = '꺼짐 — Firebase 설정이 없어 푸시를 쓰지 않습니다.';

  Future<void> init(LibraryApi api) async {
    final c = config;
    if (c == null) return;
    try {
      await Firebase.initializeApp(
        options: FirebaseOptions(
          apiKey: c.apiKey,
          appId: c.appId,
          messagingSenderId: c.senderId,
          projectId: c.projectId,
        ),
      );
      final messaging = FirebaseMessaging.instance;
      final permission = await messaging.requestPermission();
      if (permission.authorizationStatus == AuthorizationStatus.denied) {
        status = '꺼짐 — 알림 권한이 없습니다.';
        return;
      }
      final platform = kIsWeb ? 'web' : (defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android');
      // 토큰이 나오거나 바뀌면 서버에 등록한다.
      messaging.onRegistered.listen((token) => api.registerDevice(token, platform));
      await messaging.register(vapidKey: kIsWeb && c.vapidKey.isNotEmpty ? c.vapidKey : null);
      status = '켜짐 — 예약한 책이 도착하면 알려 드립니다.';
    } catch (e) {
      // 푸시가 안 돼도 앱은 그대로 쓴다.
      status = '꺼짐 — 푸시를 준비하지 못했습니다.';
    }
  }
}

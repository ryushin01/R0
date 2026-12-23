// [파일 설명] 푸시 알림(Firebase Cloud Messaging) 준비. 설정이 없거나 실패해도 앱 사용에는 지장이 없습니다.
import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../app/config.dart';
import '../data/library_api.dart';
import 'firebase_service.dart';

/// 푸시 알림(Firebase Cloud Messaging). 설정(--dart-define R0_FIREBASE_*)이 없으면 꺼진 채로 둔다.
class PushService {
  PushService(this.config, {FlutterSecureStorage? storage, Future<void> Function()? unregister})
    : _storage = storage ?? const FlutterSecureStorage(),
      _unregisterOverride = unregister;

  final FirebaseConfig? config;
  final FlutterSecureStorage _storage;
  // 테스트에서 Firebase 대신 넣는 해제 함수
  final Future<void> Function()? _unregisterOverride;
  // 앱을 다시 켠 뒤에도 지울 수 있게 등록한 설치 ID를 남겨 둔다.
  static const _deviceKey = 'r0.device';
  StreamSubscription<String>? _registration;

  /// 진행 중인 해제. 다음 등록은 이 일이 끝난 뒤에 한다.
  Future<void> released = Future.value();

  Future<void> deviceRegistered(LibraryApi api, String fid, String platform) async {
    try {
      await _storage.write(key: _deviceKey, value: fid);
      await api.registerDevice(fid, platform);
    } catch (e) {
      debugPrint('기기를 등록하지 못했습니다: ${e.runtimeType}');
    }
  }

  /// 로그아웃·로그인 만료 때 부른다. 어느 단계가 실패해도 예외를 내지 않는다.
  /// 로그인 토큰이 남아 있으면(signedIn) 서버 등록을 지운 뒤 돌아오고, FCM 해제는 기다리지 않는다.
  Future<void> release(LibraryApi api, {required bool signedIn}) {
    final server = _removeFromServer(api, signedIn);
    // 부르자마자 released를 바꿔, 바로 뒤의 등록이 해제를 앞지르지 않게 한다.
    released = server.then((registered) => registered ? _unregister() : null);
    return server;
  }

  // 등록한 적이 있으면 true
  Future<bool> _removeFromServer(LibraryApi api, bool signedIn) async {
    String? fid;
    try {
      await _registration?.cancel();
      _registration = null;
      fid = await _storage.read(key: _deviceKey);
    } catch (_) {
      return false;
    }
    if (fid == null) return false;
    if (signedIn) {
      try {
        await api.unregisterDevice(fid).timeout(const Duration(seconds: 3));
      } catch (e) {
        debugPrint('서버의 기기 등록을 지우지 못했습니다: ${e.runtimeType}');
      }
    }
    return true;
  }

  // FCM 등록을 풀면 이 설치 ID로는 더 오지 않는다(서버에 남았으면 다음 발송 때 지워짐). 실패하면 값을 남겨 다음 시작 때 다시 한다.
  Future<void> _unregister() async {
    try {
      final override = _unregisterOverride;
      if (override != null) {
        await override();
      } else {
        final c = config;
        if (c != null) {
          await ensureFirebase(c);
          await FirebaseMessaging.instance.unregister().timeout(const Duration(seconds: 5));
        }
      }
      await _storage.delete(key: _deviceKey);
    } catch (e) {
      debugPrint('푸시 등록을 해제하지 못했습니다: ${e.runtimeType}');
    }
  }

  /// 화면에 보일 상태 문구
  String status = '꺼짐 — Firebase 설정이 없어 푸시를 쓰지 않습니다.';

  Future<void> init(LibraryApi api) async {
    final c = config;
    // Firebase 설정이 없으면(빌드할 때 --dart-define을 주지 않음) 아무것도 하지 않습니다.
    if (c == null) return;
    try {
      await released;
      await ensureFirebase(c);
      final messaging = FirebaseMessaging.instance;
      // 운영체제에 알림 권한을 묻습니다(이미 정했으면 묻지 않고 결과만).
      final permission = await messaging.requestPermission();
      if (permission.authorizationStatus == AuthorizationStatus.denied) {
        status = '꺼짐 — 알림 권한이 없습니다.';
        return;
      }
      // 서버에 등록할 플랫폼 이름
      final platform = kIsWeb ? 'web' : (defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android');
      // 등록되거나 바뀌면 Firebase 설치 ID(FID, 서버가 푸시를 보낼 대상)를 서버에 등록한다.
      await _registration?.cancel();
      _registration = messaging.onRegistered.listen((fid) => deviceRegistered(api, fid, platform));
      // 웹 푸시는 VAPID 키가 있어야 합니다(앱은 필요 없음).
      await messaging.register(vapidKey: kIsWeb && c.vapidKey.isNotEmpty ? c.vapidKey : null);
      status = '켜짐 — 예약한 책이 도착하면 알려 드립니다.';
    } catch (e) {
      // 푸시가 안 돼도 앱은 그대로 쓴다.
      status = '꺼짐 — 푸시를 준비하지 못했습니다.';
    }
  }
}

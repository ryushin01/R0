// Firebase 설정 유무에 따른 오류 수집 켜짐/꺼짐. 플러그인을 부르지 않는 부분만 확인합니다.
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:r0/app/config.dart';
import 'package:r0/data/demo_library_api.dart';
import 'package:r0/services/crash_service.dart';
import 'package:r0/services/push_service.dart';

const _firebase = FirebaseConfig(apiKey: 'k', appId: 'a', senderId: 's', projectId: 'p', vapidKey: '');

AppConfig _config({FirebaseConfig? firebase = _firebase, bool demo = false, String apiUrl = 'https://api.example'}) =>
    AppConfig(apiUrl: apiUrl, demo: demo, searchUrl: '', adminUrl: '', firebase: firebase);

bool _enabled(AppConfig config, {bool web = false, bool debug = false, TargetPlatform p = TargetPlatform.android}) =>
    crashReportingEnabled(config, web: web, debug: debug, platform: p);

void main() {
  test('설정이 있는 안드로이드·iOS 배포 빌드에서만 오류를 수집한다', () {
    expect(_enabled(_config()), isTrue);
    expect(_enabled(_config(), p: TargetPlatform.iOS), isTrue);
    expect(_enabled(_config(firebase: null)), isFalse);
    expect(_enabled(_config(), web: true), isFalse);
    expect(_enabled(_config(), debug: true), isFalse);
    expect(_enabled(_config(demo: true)), isFalse);
    expect(_enabled(_config(apiUrl: '')), isFalse);
    expect(_enabled(_config(), p: TargetPlatform.macOS), isFalse);
  });

  test('설정이 없으면 오류 처리기를 바꾸지 않고 푸시도 꺼진 채다', () async {
    final flutter = FlutterError.onError;
    final platform = PlatformDispatcher.instance.onError;

    await startCrashReporting(_config(firebase: null));
    final push = PushService(null);
    await push.init(DemoLibraryApi.fromJson(File('assets/demo/seed.json').readAsStringSync(), mode: 'demo'));

    expect(FlutterError.onError, same(flutter));
    expect(PlatformDispatcher.instance.onError, same(platform));
    expect(push.status, startsWith('꺼짐'));
  });

  test('두 종류의 오류를 보내면서 이전 처리기도 부른다', () {
    final flutter = FlutterError.onError;
    final platform = PlatformDispatcher.instance.onError;
    addTearDown(() {
      FlutterError.onError = flutter;
      PlatformDispatcher.instance.onError = platform;
    });
    final calls = <String>[];
    final sent = <String>[];
    FlutterError.onError = (_) => calls.add('flutter');
    PlatformDispatcher.instance.onError = (_, _) {
      calls.add('platform');
      return true;
    };

    installCrashHandlers((error, _) => sent.add(error));
    FlutterError.onError!(FlutterErrorDetails(exception: StateError('화면 오류')));
    FlutterError.onError!(FlutterErrorDetails(exception: StateError('조용한 오류'), silent: true));
    final handled = PlatformDispatcher.instance.onError!(StateError('비동기 오류'), StackTrace.current);

    expect(calls, ['flutter', 'flutter', 'platform']);
    expect(sent, ['Bad state: 화면 오류', 'Bad state: 비동기 오류']);
    expect(handled, isTrue);
  });

  test('오류 문구에서 접속 토큰과 이메일을 지운다', () {
    final out = redactError(
      "Connection to 'https://api.example/ws?token=abc.def#' failed, Bearer abc.def, reader01@r0.example",
    );
    expect(out, "Connection to 'https://api.example/ws' failed, Bearer (가림), (이메일 가림)");
  });
}

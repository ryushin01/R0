// [파일 설명] 앱이 시작할 때 쓸 API(서버 또는 앱에 든 데모 데이터)를 고릅니다.
import 'package:flutter/services.dart';

import '../data/demo_library_api.dart';
import '../data/http_library_api.dart';
import '../data/library_api.dart';
import 'config.dart';

// bundle·probe는 테스트에서 가짜를 넣을 수 있게 받습니다(이름 있는 선택 인자).
/// 서버 연결 정하기: 데모 빌드거나 서버 주소가 없거나 2.5초 안에 답하지 않으면 앱에 든 데이터로 대신한다.
Future<LibraryApi> createApi(AppConfig config, {AssetBundle? bundle, Future<bool> Function(String)? probe}) async {
  Future<LibraryApi> demo(String mode) async {
    // 앱에 함께 묶인 데모 시드(assets/demo/seed.json, 웹 데모와 같은 데이터에서 만든 것)를 읽습니다.
    final raw = await (bundle ?? rootBundle).loadString('assets/demo/seed.json');
    return DemoLibraryApi.fromJson(raw, mode: mode);
  }

  if (config.demo || config.apiUrl.isEmpty) return demo('demo');
  final reachable = await (probe ?? HttpLibraryApi.probe)(config.apiUrl);
  // 서버가 답하면 서버, 아니면 "대체(fallback)" 표시를 단 데모 데이터
  return reachable ? HttpLibraryApi(config.apiUrl) : demo('fallback');
}

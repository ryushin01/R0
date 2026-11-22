import 'package:flutter/services.dart';

import '../data/demo_library_api.dart';
import '../data/http_library_api.dart';
import '../data/library_api.dart';
import 'config.dart';

/// 서버 연결 정하기: 데모 빌드거나 서버 주소가 없거나 2.5초 안에 답하지 않으면 앱에 든 데이터로 대신한다.
Future<LibraryApi> createApi(AppConfig config, {AssetBundle? bundle, Future<bool> Function(String)? probe}) async {
  Future<LibraryApi> demo(String mode) async {
    final raw = await (bundle ?? rootBundle).loadString('assets/demo/seed.json');
    return DemoLibraryApi.fromJson(raw, mode: mode);
  }

  if (config.demo || config.apiUrl.isEmpty) return demo('demo');
  final reachable = await (probe ?? HttpLibraryApi.probe)(config.apiUrl);
  return reachable ? HttpLibraryApi(config.apiUrl) : demo('fallback');
}

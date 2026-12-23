// [파일 설명] 앱의 시작점: API를 고르고 GetX 의존성을 등록한 뒤, 로그인 여부에 따라 로그인·본 화면을 보입니다.
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:get/get.dart';

import 'app/bootstrap.dart';
import 'app/config.dart';
import 'app/theme.dart';
import 'controllers/app_controller.dart';
import 'controllers/dm_controller.dart';
import 'controllers/feed_controller.dart';
import 'controllers/search_controller.dart';
import 'controllers/shelf_controller.dart';
import 'data/library_api.dart';
import 'services/auth_service.dart';
import 'services/crash_service.dart';
import 'services/push_service.dart';
import 'ui/pages/login_page.dart';
import 'ui/pages/shell_page.dart';

Future<void> main() async {
  // runApp 전에 플러그인(저장소·에셋 등)을 쓰려면 먼저 Flutter 엔진을 준비해야 합니다.
  WidgetsFlutterBinding.ensureInitialized();
  // 웹: 접근성 트리를 늘 켜 둔다(화면 낭독기·키보드 사용자가 따로 켜지 않아도 되게).
  if (kIsWeb) SemanticsBinding.instance.ensureSemantics();
  // 빌드할 때 --dart-define으로 받은 설정을 읽습니다.
  final config = AppConfig.fromEnvironment();
  // 뒤에 나는 오류를 놓치지 않게 가장 먼저 켭니다(Firebase 설정이 없으면 바로 돌아옴).
  await startCrashReporting(config);
  final api = await createApi(config);
  await registerApp(api, config);
  runApp(const R0App());
}

/// GetX 의존성 등록(테스트에서도 같은 순서로 쓴다)
Future<AppController> registerApp(LibraryApi api, AppConfig config) async {
  // 테스트가 여러 번 불러도 깨끗한 상태에서 시작하게 등록을 모두 지웁니다.
  Get.reset();
  final app = Get.put(
    AppController(api: api, config: config, auth: AuthService(api, config.apiUrl), push: PushService(config.firebase)),
  );
  await app.restore();
  // lazyPut: 처음 찾을 때 만듭니다. fenix: true면 화면을 떠나 지워졌다가도 다시 찾으면 새로 만듭니다.
  Get.lazyPut(() => FeedController(api), fenix: true);
  Get.lazyPut(() => BookSearchController(api), fenix: true);
  Get.lazyPut(() => ShelfController(api), fenix: true);
  Get.lazyPut(() => DmController(api), fenix: true);
  return app;
}

class R0App extends StatelessWidget {
  const R0App({super.key});

  @override
  Widget build(BuildContext context) {
    final app = Get.find<AppController>();
    return GetMaterialApp(
      title: 'R0 도서관 앱',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      locale: const Locale('ko', 'KR'),
      // Obx: 안에서 읽은 관찰 값(session)이 바뀌면 이 부분만 다시 그립니다(로그인·로그아웃하면 화면 전환).
      home: Obx(() => app.session.value == null ? const LoginPage() : const ShellPage()),
    );
  }
}

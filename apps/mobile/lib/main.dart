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
import 'services/push_service.dart';
import 'ui/pages/login_page.dart';
import 'ui/pages/shell_page.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // 웹: 접근성 트리를 늘 켜 둔다(화면 낭독기·키보드 사용자가 따로 켜지 않아도 되게).
  if (kIsWeb) SemanticsBinding.instance.ensureSemantics();
  final config = AppConfig.fromEnvironment();
  final api = await createApi(config);
  await registerApp(api, config);
  runApp(const R0App());
}

/// GetX 의존성 등록(테스트에서도 같은 순서로 쓴다)
Future<AppController> registerApp(LibraryApi api, AppConfig config) async {
  Get.reset();
  final app = Get.put(
    AppController(api: api, config: config, auth: AuthService(api, config.apiUrl), push: PushService(config.firebase)),
  );
  await app.restore();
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
      home: Obx(() => app.session.value == null ? const LoginPage() : const ShellPage()),
    );
  }
}

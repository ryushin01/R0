// [파일 설명] 첫 화면(로그인 전): 오프닝 제목, 데모 안내, 로그인·둘러보기 버튼, 로고 출처
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app/config.dart';
import '../../app/theme.dart';
import '../../controllers/app_controller.dart';
import '../widgets/hud.dart';
import '../widgets/starfield.dart';

/// 첫 화면: 오프닝 제목과 로그인(도서관 로그인 화면 또는 데모 입장)
class LoginPage extends StatelessWidget {
  const LoginPage({super.key});

  @override
  Widget build(BuildContext context) {
    final app = Get.find<AppController>();
    return Scaffold(
      body: Starfield(
        child: SafeArea(
          child: Column(
            children: [
              if (app.modeNotice != null) StatusBanner(app.modeNotice!),
              Expanded(
                child: Center(
                  // 작은 화면이나 큰 글자 설정에서도 넘치지 않게 스크롤을 둡니다.
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(24),
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 420),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const R0Logo(size: 96, semanticLabel: 'R0 로고'),
                          const SizedBox(height: 28),
                          const WideTitle('R0: Read Zero', size: 24),
                          const SizedBox(height: 18),
                          const Text(
                            '도서관 이용자 앱\n소식을 보고, 책을 찾고, 빌린 책과 예약을 챙기고, 사서에게 물어봅니다.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 16,
                              height: 1.6,
                              color: R0Colors.textBright,
                              shadows: glowShadows,
                            ),
                          ),
                          const SizedBox(height: 36),
                          // Obx: 진행 중·오류 상태가 바뀌면 버튼 묶음만 다시 그립니다.
                          Obx(() {
                            final busy = app.busy.value;
                            return Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                if (app.error.value != null)
                                  // liveRegion: 오류 문구가 나타나면 스크린리더가 바로 읽습니다(웹의 role="alert"와 비슷).
                                  Semantics(
                                    liveRegion: true,
                                    child: Padding(
                                      padding: const EdgeInsets.only(bottom: 16),
                                      child: Text(app.error.value!, style: const TextStyle(color: R0Colors.danger)),
                                    ),
                                  ),
                                // 서버에 붙었으면 도서관 로그인, 데모·오프라인이면 둘러보기 입장
                                if (!app.isDemo)
                                  HudButton(
                                    label: '도서관 계정으로 로그인',
                                    expand: true,
                                    // 진행 중에는 null을 넘겨 버튼을 끕니다(두 번 누르기 방지).
                                    onPressed: busy ? null : app.loginWithLibrary,
                                  ),
                                if (app.isDemo) ...[
                                  HudButton(
                                    label: '이용자로 둘러보기',
                                    accent: true,
                                    expand: true,
                                    onPressed: busy ? null : app.loginDemo,
                                  ),
                                  const SizedBox(height: 12),
                                  const Text(
                                    '가상의 이용자 "이하늘"(이용증 20260001)로 들어갑니다.',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(fontSize: 13, color: R0Colors.textDim),
                                  ),
                                ],
                              ],
                            );
                          }),
                          const SizedBox(height: 40),
                          TextButton(
                            onPressed: () => launchUrl(Uri.parse(logoCreditUrl)),
                            child: const Text(
                              logoCredit,
                              style: TextStyle(
                                fontSize: 12,
                                color: R0Colors.textDim,
                                decoration: TextDecoration.underline,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

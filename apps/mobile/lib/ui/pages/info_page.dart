// [파일 설명] 정보 화면: 내 이용증, 이용 규칙, 푸시 상태, 다른 화면 링크, 출처, 로그아웃
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app/config.dart';
import '../../app/theme.dart';
import '../../controllers/app_controller.dart';
import '../widgets/hud.dart';
import '../widgets/starfield.dart';

/// 정보: 이용 규칙, 푸시 상태, 다른 화면 축, 출처, 로그아웃
class InfoPage extends StatelessWidget {
  const InfoPage({super.key});

  @override
  Widget build(BuildContext context) {
    final app = Get.find<AppController>();
    // 바깥 링크 한 줄을 만드는 지역 함수. 아이콘에 "새 창" 의미를 붙여 스크린리더가 알게 합니다.
    Widget link(String label, String url) => ListTile(
      contentPadding: EdgeInsets.zero,
      title: Text(label, style: const TextStyle(decoration: TextDecoration.underline)),
      trailing: const Icon(Icons.open_in_new, semanticLabel: '새 창'),
      // 기기의 브라우저(웹은 새 탭)로 엽니다.
      onTap: () => launchUrl(Uri.parse(url)),
    );
    return Starfield(
      horizon: false,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 28, 20, 40),
        children: [
          const Center(child: R0Logo(size: 72, semanticLabel: 'R0 로고')),
          const SizedBox(height: 16),
          const WideTitle('Read Zero', size: 20),
          const SizedBox(height: 24),
          Obx(
            () => Text(
              app.session.value == null ? '' : '${app.session.value!.name}님 · 이용증 ${app.session.value!.cardNo}',
              textAlign: TextAlign.center,
            ),
          ),
          const SizedBox(height: 24),
          const LogHeader('Rules · 이용 규칙', heading: '이용 규칙'),
          const SizedBox(height: 8),
          const Text(
            '한 번에 5권, 14일 동안 빌릴 수 있습니다. 연장은 한 번(7일), 예약은 3권까지이고, 예약한 책이 돌아오면 3일 동안 보관합니다. 연체하면 연체한 날만큼 대출이 정지됩니다.',
            style: TextStyle(height: 1.6),
          ),
          const SizedBox(height: 24),
          const LogHeader('Signal · 푸시 알림', heading: '푸시 알림'),
          const SizedBox(height: 8),
          Text(app.push.status),
          const SizedBox(height: 24),
          const LogHeader('Links · 다른 화면', heading: '다른 화면'),
          link('도서관 내부 검색 웹', app.config.searchUrl),
          link('사서 어드민 웹', app.config.adminUrl),
          const SizedBox(height: 16),
          const LogHeader('Credits · 출처', heading: '출처'),
          link(logoCredit, logoCreditUrl),
          link('서지 정보: Open Library (CC0)', 'https://openlibrary.org/'),
          link('음반 서지: MusicBrainz (CC0)', 'https://musicbrainz.org/'),
          const ListTile(contentPadding: EdgeInsets.zero, title: Text('글꼴: Varela Round · Pretendard (SIL OFL 1.1)')),
          const SizedBox(height: 24),
          HudButton(label: '로그아웃', expand: true, onPressed: app.logout),
          const SizedBox(height: 12),
          Text(
            'R0 v1.3.15',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 12, color: R0Colors.textDim.withValues(alpha: 0.9)),
          ),
        ],
      ),
    );
  }
}

// [파일 설명] 로그인한 뒤의 본 화면 틀: 위쪽 안내 띠와 아래 메뉴(NavigationBar)로 다섯 화면을 오갑니다.
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../controllers/app_controller.dart';
import '../widgets/hud.dart';
import 'dm_page.dart';
import 'feed_page.dart';
import 'info_page.dart';
import 'search_page.dart';
import 'shelf_page.dart';

/// 하단 메뉴: 피드 · 검색 · 내 서재 · 대화 · 정보
class ShellPage extends StatefulWidget {
  const ShellPage({super.key});

  @override
  State<ShellPage> createState() => _ShellPageState();
}

class _ShellPageState extends State<ShellPage> {
  int _index = 0;

  static const _destinations = [
    NavigationDestination(icon: Icon(Icons.dynamic_feed_outlined), selectedIcon: Icon(Icons.dynamic_feed), label: '피드'),
    NavigationDestination(icon: Icon(Icons.search), label: '검색'),
    NavigationDestination(
      icon: Icon(Icons.auto_stories_outlined),
      selectedIcon: Icon(Icons.auto_stories),
      label: '내 서재',
    ),
    NavigationDestination(icon: Icon(Icons.chat_bubble_outline), selectedIcon: Icon(Icons.chat_bubble), label: '대화'),
    NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: '정보'),
  ];

  @override
  Widget build(BuildContext context) {
    final app = Get.find<AppController>();
    // const 위젯 목록: 한 번만 만들어 다시 그릴 때 새로 만들지 않습니다.
    final pages = const [FeedPage(), SearchPage(), ShelfPage(), DmPage(), InfoPage()];
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            // 데모·오프라인일 때만 안내 띠(collection if: 조건이 참일 때만 목록에 넣음)
            if (app.modeNotice != null) StatusBanner(app.modeNotice!),
            Expanded(
              // IndexedStack: 다섯 화면을 모두 만들어 두고 고른 것만 보입니다. 탭을 바꿔도 스크롤 위치·입력이 남습니다.
              child: IndexedStack(index: _index, children: pages),
            ),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        destinations: _destinations,
      ),
    );
  }
}

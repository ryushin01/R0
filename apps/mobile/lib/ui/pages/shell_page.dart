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
    final pages = const [FeedPage(), SearchPage(), ShelfPage(), DmPage(), InfoPage()];
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            if (app.modeNotice != null) StatusBanner(app.modeNotice!),
            Expanded(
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
